import type { PasswordHasher } from "#contexts/auth/infrastructure/password-hasher.js";
import type { SessionService, SessionTokens } from "#contexts/auth/application/session.service.js";
import { normalizeEmail } from "#contexts/users/domain/email.js";
import { assertValidPassword } from "#contexts/users/domain/password-policy.js";
import { type PublicUser, toPublicUser } from "#contexts/users/domain/user.entity.js";
import { InvalidCredentialsError } from "#contexts/auth/domain/auth.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

export type RegisterInput = {
  email: string;
  password: string;
  name: string;
};

export type LoginResult = SessionTokens & { user: PublicUser };

export class AuthService {
  constructor(
    private userRepository: UserRepository,
    private passwordHasher: PasswordHasher,
    private sessionService: SessionService,
  ) {}

  // Anyone who registers is a member
  // Admins are created with the admin:create script or by another admin (POST /users)
  async register(input: RegisterInput): Promise<PublicUser> {
    assertValidPassword(input.password);

    const user = await this.userRepository.create({
      email: normalizeEmail(input.email),
      password_hash: await this.passwordHasher.hash(input.password),
      name: input.name,
      role: "member",
    });

    return toPublicUser(user);
  }

  // Used by the admin:create script, never by the API.
  // An email that is already registered is promoted and keeps its name and password.
  async promoteToAdmin(email: string): Promise<PublicUser | null> {
    const user = await this.userRepository.findByEmail(normalizeEmail(email));
    if (!user) {
      return null;
    }

    const updated = await this.userRepository.update(user.id, { role: "admin" });
    return updated && toPublicUser(updated);
  }

  async createAdmin(input: RegisterInput): Promise<PublicUser> {
    assertValidPassword(input.password);

    const user = await this.userRepository.create({
      email: normalizeEmail(input.email),
      password_hash: await this.passwordHasher.hash(input.password),
      name: input.name,
      role: "admin",
    });

    return toPublicUser(user);
  }

  async login(email: string, password: string): Promise<LoginResult> {
    const user = await this.userRepository.findByEmail(normalizeEmail(email));

    if (!user) {
      await this.passwordHasher.spendTime(password);
      throw new InvalidCredentialsError();
    }
    if (!(await this.passwordHasher.verify(password, user.password_hash))) {
      throw new InvalidCredentialsError();
    }

    return {
      ...(await this.sessionService.start(user.id)),
      user: toPublicUser(user),
    };
  }
}
