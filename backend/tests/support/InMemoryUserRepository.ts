import type { IUserRepository } from '../../src/interfaces/IUserRepository.js';
import type { PageParams, Paginated } from '../../src/interfaces/pagination.js';
import type {
  CreateUserData,
  UpdateUserData,
  User,
  UserFilter,
  UserWithPassword,
} from '../../src/models/User.js';
import { InMemoryRepository } from './InMemoryRepository.js';

const toPublic = ({ passwordHash: _hash, ...user }: UserWithPassword): User => user;

export class InMemoryUserRepository
  extends InMemoryRepository<UserWithPassword>
  implements IUserRepository
{
  public async findById(id: string): Promise<User | null> {
    const user = this.find(id);
    return user ? toPublic(user) : null;
  }

  public async findMany(params: PageParams & UserFilter): Promise<Paginated<User>> {
    const items = this.all()
      .filter((u) => params.role === undefined || u.role === params.role)
      .filter((u) => params.active === undefined || u.active === params.active)
      .filter((u) => InMemoryRepository.matches(`${u.name} ${u.email}`, params.search))
      .sort((a, b) => a.name.localeCompare(b.name));
    const page = this.page(items, params);
    return { ...page, items: page.items.map(toPublic) };
  }

  public async create(data: CreateUserData): Promise<User> {
    return toPublic(this.insert({ ...data, active: true, createdAt: new Date() }));
  }

  public async update(id: string, data: UpdateUserData): Promise<User> {
    return toPublic(this.patch(id, data));
  }

  public async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    return this.all().find((u) => u.email === email) ?? null;
  }

  public async existsByEmail(email: string, ignoreId?: string): Promise<boolean> {
    return this.all().some((u) => u.email === email && u.id !== ignoreId);
  }

  public async countActiveAdmins(): Promise<number> {
    return this.all().filter((u) => u.role === 'ADMIN' && u.active).length;
  }
}
