import type { PasswordHasher } from "#contexts/users/application/password-hasher.js";
import { normalizeEmail } from "#contexts/users/domain/email.js";
import { assertValidPassword } from "#contexts/users/domain/password-policy.js";
import { type PublicUser, toPublicUser, type UserRole } from "#contexts/users/domain/user.entity.js";
import { UserNotFoundError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

export type CreateUserInput = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
};

// What an admin can do with users
// Signup / login are in AuthService
export class UserService {
  constructor(
    private userRepository: UserRepository,
    private passwordHasher: PasswordHasher,
  ) {}

  async findAll(): Promise<PublicUser[]> {
    const users = await this.userRepository.findAll();
    return users.map(toPublicUser);
  }

  async findById(id: string): Promise<PublicUser> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new UserNotFoundError(id);
    }
    return toPublicUser(user);
  }

  async create(input: CreateUserInput): Promise<PublicUser> {
    assertValidPassword(input.password);

    const user = await this.userRepository.create({
      email: normalizeEmail(input.email),
      password_hash: await this.passwordHasher.hash(input.password),
      name: input.name,
      role: input.role,
    });

    return toPublicUser(user);
  }
}
