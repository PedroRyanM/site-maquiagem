import { UnauthorizedError } from '../exceptions/index.js';
import type { IUserRepository } from '../interfaces/IUserRepository.js';
import type { IPasswordHasher, ITokenService } from '../interfaces/security.js';
import type { AuthUser, User } from '../models/User.js';
import type { LoginInput } from '../validators/userValidators.js';

export interface LoginResult {
  token: string;
  user: User;
}

/** Autenticação. As dependências chegam pelo construtor (injeção de dependência). */
export class AuthService {
  /** Mensagem única para não revelar se o e-mail existe. */
  private static readonly INVALID = 'E-mail ou senha incorretos.';

  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
  ) {}

  public async login({ email, password }: LoginInput): Promise<LoginResult> {
    const found = await this.users.findByEmailWithPassword(email);
    if (!found || !(await this.hasher.compare(password, found.passwordHash))) {
      throw new UnauthorizedError(AuthService.INVALID);
    }
    if (!found.active) {
      throw new UnauthorizedError('Usuário desativado. Fale com a administração.');
    }
    const { passwordHash: _ignored, ...user } = found;
    return { token: this.tokens.sign({ id: user.id, name: user.name, role: user.role }), user };
  }

  /** Confirma no banco que o dono do token ainda existe e está ativo. */
  public async me(auth: AuthUser): Promise<User> {
    const user = await this.users.findById(auth.id);
    if (!user || !user.active) throw new UnauthorizedError('Usuário não encontrado ou desativado.');
    return user;
  }
}
