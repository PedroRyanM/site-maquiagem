import { BusinessRuleError, ConflictError, NotFoundError } from '../exceptions/index.js';
import type { IUserRepository } from '../interfaces/IUserRepository.js';
import type { Paginated } from '../interfaces/pagination.js';
import type { IPasswordHasher } from '../interfaces/security.js';
import type { AuthUser, UpdateUserData, User } from '../models/User.js';
import type {
  CreateUserInput,
  ListUsersQuery,
  UpdateUserInput,
} from '../validators/userValidators.js';

/** Gestão de usuários do painel (somente ADMIN, garantido nas rotas). */
export class UserService {
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
  ) {}

  public list(query: ListUsersQuery): Promise<Paginated<User>> {
    return this.users.findMany(query);
  }

  public async getById(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError('Usuário', id);
    return user;
  }

  public async create(input: CreateUserInput): Promise<User> {
    await this.ensureEmailAvailable(input.email);
    return this.users.create({
      name: input.name,
      email: input.email,
      role: input.role,
      passwordHash: await this.hasher.hash(input.password),
    });
  }

  public async update(id: string, input: UpdateUserInput, actor: AuthUser): Promise<User> {
    const current = await this.getById(id);

    // RN14: ninguém se desativa ou se rebaixa (evita ficar sem administrador).
    if (
      id === actor.id &&
      (input.active === false || (input.role && input.role !== current.role))
    ) {
      throw new BusinessRuleError(
        'Você não pode desativar nem alterar o perfil do seu próprio usuário.',
      );
    }
    const losesAdmin =
      current.role === 'ADMIN' &&
      current.active &&
      (input.active === false || (input.role !== undefined && input.role !== 'ADMIN'));
    if (losesAdmin && (await this.users.countActiveAdmins()) <= 1) {
      throw new BusinessRuleError('O sistema precisa de pelo menos um administrador ativo.');
    }
    if (input.email && input.email !== current.email) {
      await this.ensureEmailAvailable(input.email, id);
    }

    const data: UpdateUserData = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.email !== undefined) data.email = input.email;
    if (input.role !== undefined) data.role = input.role;
    if (input.active !== undefined) data.active = input.active;
    if (input.password !== undefined) data.passwordHash = await this.hasher.hash(input.password);
    return this.users.update(id, data);
  }

  /** Exclusão lógica: preserva o histórico de pedidos e movimentações do usuário. */
  public deactivate(id: string, actor: AuthUser): Promise<User> {
    return this.update(id, { active: false }, actor);
  }

  private async ensureEmailAvailable(email: string, ignoreId?: string): Promise<void> {
    if (await this.users.existsByEmail(email, ignoreId)) {
      throw new ConflictError('Já existe um usuário com este e-mail.');
    }
  }
}
