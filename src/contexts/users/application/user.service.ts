import type { PasswordHasher } from "#contexts/auth/infrastructure/password-hasher.js";
import { normalizeEmail } from "#contexts/users/domain/email.js";
import { assertValidPassword } from "#contexts/users/domain/password-policy.js";
import { type NewUser, type PublicUser, toPublicUser, type UserPage, type UserQuery, type UserRole } from "#contexts/users/domain/user.entity.js";
import { OwnRoleChangeError, UserNotFoundError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

export type CreateUserInput = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
};

// Every field is optional: only the ones present are changed
export type UpdateUserInput = Partial<CreateUserInput>;

// What an admin can do with users
// Signup / login are in AuthService
export class UserService {
  constructor(
    private userRepository: UserRepository,
    private passwordHasher: PasswordHasher
  ) {}

  async findPage(query: UserQuery): Promise<UserPage> {
    // Both queries run at the same time
    const [users, total] = await Promise.all([
      this.userRepository.findAll(query),
      this.userRepository.count(query)
    ]);
    return { users: users.map(toPublicUser), total };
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
      role: input.role
    });

    return toPublicUser(user);
  }

  // actorId is the admin who is making the change
  async update(id: string, input: UpdateUserInput, actorId: string): Promise<PublicUser> {
    const target = await this.findById(id);

    // Compared with the stored id: the one in the URL could be written in uppercase
    if (input.role !== undefined && input.role !== target.role && target.id === actorId) {
      throw new OwnRoleChangeError();
    }

    // Separate so that the plain password never gets into changes and the email can be normalized
    // Everything else (rest) is saved as it comes
    const { password, email, ...rest } = input;
    const changes: Partial<NewUser> = { ...rest };
    if (email !== undefined) {
      changes.email = normalizeEmail(email);
    }
    if (password !== undefined) {
      assertValidPassword(password);
      changes.password_hash = await this.passwordHasher.hash(password);
    }

    // Whoever knew the old password must not stay logged in
    const updated =
      password === undefined
        ? await this.userRepository.update(target.id, changes) // The password did NOT change, sessions are NOT ended
        : await this.userRepository.updateAndEndSessions(target.id, changes); // The password DID change, sessions are ended
    if (!updated) {
      throw new UserNotFoundError(id);
    }
    return toPublicUser(updated);
  }
}
