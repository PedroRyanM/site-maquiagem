import type {
  CreateUserData,
  UpdateUserData,
  User,
  UserFilter,
  UserWithPassword,
} from '../models/User.js';
import type { IRepository } from './IRepository.js';

export interface IUserRepository extends IRepository<
  User,
  CreateUserData,
  UpdateUserData,
  UserFilter
> {
  findByEmailWithPassword(email: string): Promise<UserWithPassword | null>;
  existsByEmail(email: string, ignoreId?: string): Promise<boolean>;
  countActiveAdmins(): Promise<number>;
}
