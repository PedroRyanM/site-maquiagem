import { randomInt } from 'node:crypto';

import { Money } from '../domain/Money.js';
import type { OrderStatusMachine } from '../domain/orders/OrderStatusMachine.js';
import type { StockOperation } from '../domain/stock/StockOperation.js';
import type { MovementType, OrderStatus, PaymentMethod, SalesChannel } from '../domain/types.js';
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../exceptions/index.js';
import type { IProductRepository } from '../interfaces/ICatalogRepositories.js';
import type { IOrderRepository } from '../interfaces/IOrderRepository.js';
import type { IUnitOfWork, TransactionalRepositories } from '../interfaces/IUnitOfWork.js';
import { type Paginated, mapPage } from '../interfaces/pagination.js';
import type { Order, OrderView, PublicOrderReceipt } from '../models/Order.js';
import type { AuthUser } from '../models/User.js';
import type {
  CreateOrderInput,
  ListOrdersQuery,
  PublicOrderInput,
} from '../validators/orderValidators.js';
import { CustomerService } from './CustomerService.js';

interface NewOrder {
  customer: CreateOrderInput['customer'];
  items: CreateOrderInput['items'];
  paymentMethod: PaymentMethod;
  notes: string;
  channel: SalesChannel;
}

/** Gera códigos legíveis como PED-261203-4F7K (data + 4 caracteres aleatórios). */
export function generateOrderCode(now = new Date()): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O e 1/I para não confundir
  const date = now.toISOString().slice(2, 10).replaceAll('-', '');
  const suffix = Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('');
  return `PED-${date}-${suffix}`;
}

export class OrderService {
  constructor(
    private readonly orders: IOrderRepository,
    private readonly products: IProductRepository,
    private readonly uow: IUnitOfWork,
    private readonly statusMachine: OrderStatusMachine,
    private readonly stockOperations: ReadonlyMap<MovementType, StockOperation>,
  ) {}

  // ------------------------------------------------------------------ consultas

  public async list(query: ListOrdersQuery, viewer: AuthUser): Promise<Paginated<OrderView>> {
    return mapPage(await this.orders.findMany(query), (o) => this.present(o, viewer));
  }

  public async getById(id: string, viewer: AuthUser): Promise<OrderView> {
    return this.present(await this.findOrFail(id), viewer);
  }

  public async getReceipt(code: string): Promise<PublicOrderReceipt> {
    const order = await this.orders.findByCode(code);
    if (!order) throw new NotFoundError('Pedido', code);
    return this.toReceipt(order);
  }

  // ------------------------------------------------------------------ criação

  /** HU03: pedido pela vitrine. Sempre canal SITE, sem usuário responsável. */
  public async createPublic(input: PublicOrderInput): Promise<PublicOrderReceipt> {
    const order = await this.create({ ...input, channel: 'SITE' }, null);
    return this.toReceipt(order);
  }

  /** HU06: pedido lançado pela equipe. */
  public async createByStaff(input: CreateOrderInput, actor: AuthUser): Promise<OrderView> {
    return this.present(await this.create(input, actor), actor);
  }

  /**
   * RN01: o pedido nasce PENDENTE e ainda NÃO baixa estoque.
   * RN05: preço e custo de cada item são copiados do produto neste momento.
   * RN10: produto inativo ou sem saldo suficiente não entra.
   * Cliente e pedido são gravados na mesma transação.
   */
  private async create(input: NewOrder, actor: AuthUser | null): Promise<Order> {
    const items = this.mergeItems(input.items);
    const products = await this.products.findByIds(items.map((i) => i.productId));

    const lines = items.map(({ productId, quantity }) => {
      const product = products.find((p) => p.id === productId);
      if (!product || !product.active) {
        throw new ValidationError('Produto indisponível.', [
          { field: 'items', message: `Produto ${productId} não está disponível.` },
        ]);
      }
      if (product.stock < quantity) {
        throw new BusinessRuleError(
          `"${product.name}" tem apenas ${product.stock} unidade(s) disponível(is).`,
          'INSUFFICIENT_STOCK',
          { productId, available: product.stock, requested: quantity },
        );
      }
      return { productId, quantity, unitPrice: product.salePrice, unitCost: product.costPrice };
    });

    const totalCents = lines.reduce(
      (sum, line) => sum + Money.toCents(line.unitPrice) * line.quantity,
      0,
    );

    return this.uow.run(async (tx) => {
      const customer = await CustomerService.findOrCreate(tx.customers, input.customer);
      return tx.orders.create({
        code: generateOrderCode(),
        channel: input.channel,
        paymentMethod: input.paymentMethod,
        notes: input.notes,
        total: Money.toReais(totalCents),
        customerId: customer.id,
        createdById: actor?.id ?? null,
        items: lines,
      });
    });
  }

  // ------------------------------------------------------------------ status

  /**
   * Muda o status respeitando a máquina de estados (RN02) e, na MESMA transação,
   * baixa (RN03) ou devolve (RN04) o estoque de todos os itens.
   * Se faltar estoque em qualquer item, nada é alterado (rollback).
   */
  public async changeStatus(id: string, to: OrderStatus, actor: AuthUser): Promise<OrderView> {
    const order = await this.findOrFail(id);
    this.statusMachine.assertTransition(order.status, to);
    const effect = this.statusMachine.stockEffect(order.status, to);

    await this.uow.run(async (tx) => {
      const changed = await tx.orders.changeStatus(order.id, order.status, to);
      if (!changed) {
        throw new ConflictError('O pedido foi alterado por outra pessoa. Atualize a página.');
      }
      if (effect === 'DECREMENT') await this.applyStock(tx, order, 'SAIDA', actor);
      if (effect === 'RESTOCK') await this.applyStock(tx, order, 'ENTRADA', actor);
    });

    return this.getById(id, actor);
  }

  private async applyStock(
    tx: TransactionalRepositories,
    order: Order,
    type: 'SAIDA' | 'ENTRADA',
    actor: AuthUser,
  ): Promise<void> {
    const operation = this.stockOperations.get(type);
    if (!operation) throw new Error(`Operação de estoque ${type} não registrada.`);

    const locked = await tx.stock.lockStock(order.items.map((i) => i.productId));
    for (const item of order.items) {
      const product = locked.find((p) => p.id === item.productId);
      if (!product) throw new NotFoundError('Produto', item.productId);

      // Polimorfismo: a mesma chamada serve para saída (confirmação) e entrada (cancelamento).
      const result = operation.apply({
        productName: product.name,
        currentStock: product.stock,
        quantity: item.quantity,
        reason: `${type === 'SAIDA' ? 'Venda' : 'Cancelamento'} – pedido ${order.code}`,
      });
      await tx.stock.setStock(product.id, result.balanceAfter);
      await tx.stockMovements.create({
        ...result,
        productId: product.id,
        userId: actor.id,
        orderId: order.id,
      });
    }
  }

  // ------------------------------------------------------------------ auxiliares

  private async findOrFail(id: string): Promise<Order> {
    const order = await this.orders.findById(id);
    if (!order) throw new NotFoundError('Pedido', id);
    return order;
  }

  /** Soma quantidades se o mesmo produto vier repetido no carrinho. */
  private mergeItems(items: NewOrder['items']): NewOrder['items'] {
    const merged = new Map<string, number>();
    for (const { productId, quantity } of items) {
      merged.set(productId, (merged.get(productId) ?? 0) + quantity);
    }
    return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
  }

  private present(order: Order, viewer: AuthUser): OrderView {
    const showCost = viewer.role === 'ADMIN';
    return {
      ...order,
      items: order.items.map(({ unitCost, ...item }) => (showCost ? { ...item, unitCost } : item)),
      nextStatuses: this.statusMachine.nextStatuses(order.status),
    };
  }

  private toReceipt(order: Order): PublicOrderReceipt {
    return {
      code: order.code,
      status: order.status,
      total: order.total,
      createdAt: order.createdAt,
      items: order.items.map(({ productName, quantity, unitPrice, subtotal }) => ({
        productName,
        quantity,
        unitPrice,
        subtotal,
      })),
    };
  }
}
