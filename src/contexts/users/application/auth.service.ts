import type { PasswordHasher } from "#contexts/users/application/password-hasher.js";
import type { TokenSigner } from "#contexts/users/application/token-signer.js";
import { normalizeEmail } from "#contexts/users/domain/email.js";
import { assertValidPassword } from "#contexts/users/domain/password-policy.js";
import { type PublicUser, toPublicUser } from "#contexts/users/domain/user.entity.js";
import { InvalidCredentialsError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

export type RegisterInput = {
  email: string;
  password: string;
  name: string;
};

export type LoginResult = {
  token: string;
  user: PublicUser;
};

export class AuthService {
  constructor(
    private userRepository: UserRepository,
    private passwordHasher: PasswordHasher,
    private tokenSigner: TokenSigner,
  ) {}

  // Anyone who registers is a member. Admins are created with the admin:create script.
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
      token: await this.tokenSigner.sign(user.id),
      user: toPublicUser(user),
    };
  }
}
