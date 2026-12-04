import type { Prisma, PrismaClient } from '@prisma/client';

import type { IUserRepository } from '../../interfaces/IUserRepository.js';
import {
  type PageParams,
  type Paginated,
  paginate,
  toSkipTake,
} from '../../interfaces/pagination.js';
import type {
  CreateUserData,
  UpdateUserData,
  User,
  UserFilter,
  UserWithPassword,
} from '../../models/User.js';

/** Campos públicos: o hash da senha nunca sai deste repositório sem pedido explícito. */
const publicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaClient | Prisma.TransactionClient) {}

  public findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id }, select: publicSelect });
  }

  public async findMany(params: PageParams & UserFilter): Promise<Paginated<User>> {
    const where: Prisma.UserWhereInput = {
      role: params.role,
      active: params.active,
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: 'insensitive' } },
          { email: { contains: params.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: publicSelect,
        orderBy: { name: 'asc' },
        ...toSkipTake(params),
      }),
      this.prisma.user.count({ where }),
    ]);
    return paginate(items, total, params);
  }

  public create(data: CreateUserData): Promise<User> {
    return this.prisma.user.create({ data, select: publicSelect });
  }

  public update(id: string, data: UpdateUserData): Promise<User> {
    return this.prisma.user.update({ where: { id }, data, select: publicSelect });
  }

  public async delete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }

  public findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { ...publicSelect, passwordHash: true },
    });
  }

  public async existsByEmail(email: string, ignoreId?: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { email, ...(ignoreId && { id: { not: ignoreId } }) },
    });
    return count > 0;
  }

  public countActiveAdmins(): Promise<number> {
    return this.prisma.user.count({ where: { role: 'ADMIN', active: true } });
  }
}
