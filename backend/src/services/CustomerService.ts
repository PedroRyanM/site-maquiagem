import { BusinessRuleError, ConflictError, NotFoundError } from '../exceptions/index.js';
import type { ICustomerRepository } from '../interfaces/IInventoryRepositories.js';
import type { PageParams, Paginated } from '../interfaces/pagination.js';
import type { Customer, UpdateCustomerData } from '../models/Customer.js';
import type {
  CreateCustomerInput,
  CustomerInput,
  UpdateCustomerInput,
} from '../validators/inventoryValidators.js';

/** Clientes com cuidados de LGPD (RN12 e HU13). */
export class CustomerService {
  public static readonly ANONYMIZED_NAME = 'Cliente anonimizado';

  constructor(private readonly customers: ICustomerRepository) {}

  public list(params: PageParams): Promise<Paginated<Customer>> {
    return this.customers.findMany(params);
  }

  public async getById(id: string): Promise<Customer> {
    const customer = await this.customers.findById(id);
    if (!customer) throw new NotFoundError('Cliente', id);
    return customer;
  }

  public async create(input: CreateCustomerInput): Promise<Customer> {
    if (await this.customers.findByPhone(input.phone)) {
      throw new ConflictError('Já existe um cliente com este telefone.');
    }
    return this.customers.create({
      name: input.name,
      phone: input.phone,
      email: input.email,
      consentAt: new Date(),
    });
  }

  /**
   * Usado nos pedidos: reaproveita o cliente pelo telefone ou cria um novo.
   * Recebe o repositório para poder rodar dentro da transação do pedido.
   */
  public static async findOrCreate(
    repo: ICustomerRepository,
    input: CustomerInput,
  ): Promise<Customer> {
    const existing = await repo.findByPhone(input.phone);
    if (existing && !existing.anonymizedAt) {
      return repo.update(existing.id, { name: input.name, email: input.email ?? existing.email });
    }
    return repo.create({ ...input, consentAt: new Date() });
  }

  public async update(id: string, input: UpdateCustomerInput): Promise<Customer> {
    const current = await this.getById(id);
    this.ensureNotAnonymized(current);
    if (input.phone && input.phone !== current.phone) {
      const other = await this.customers.findByPhone(input.phone);
      if (other && other.id !== id)
        throw new ConflictError('Já existe um cliente com este telefone.');
    }
    const data: UpdateCustomerData = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.phone !== undefined) data.phone = input.phone;
    if (input.email !== undefined) data.email = input.email;
    return this.customers.update(id, data);
  }

  /**
   * Direito de eliminação (LGPD): apaga os dados pessoais, mas mantém o pedido
   * (sem identificação) para não distorcer os relatórios de vendas.
   */
  public async anonymize(id: string): Promise<Customer> {
    const current = await this.getById(id);
    this.ensureNotAnonymized(current);
    return this.customers.update(id, {
      name: CustomerService.ANONYMIZED_NAME,
      phone: `anon-${id.slice(0, 8)}`,
      email: null,
      anonymizedAt: new Date(),
    });
  }

  /** Sem pedidos: apaga de vez. Com pedidos: só anonimizando. */
  public async remove(id: string): Promise<void> {
    const current = await this.getById(id);
    if (current.orderCount > 0) {
      throw new BusinessRuleError(
        'Cliente com pedidos não pode ser excluído. Use "anonimizar" para remover os dados pessoais.',
      );
    }
    await this.customers.delete(id);
  }

  private ensureNotAnonymized(customer: Customer): void {
    if (customer.anonymizedAt) throw new BusinessRuleError('Este cliente foi anonimizado.');
  }
}
