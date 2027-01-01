import type { PasswordHasher } from "#contexts/auth/infrastructure/password-hasher.js";
import { normalizeEmail } from "#contexts/users/domain/email.js";
import { assertValidPassword } from "#contexts/users/domain/password-policy.js";
import { type NewUser, type PublicUser, toPublicUser, type UserPage, type UserQuery, type UserRole } from "#contexts/users/domain/user.entity.js";
import { OwnRoleChangeError, UserNotFoundError, WrongPasswordError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

export type CreateUserInput = {
  email: string;
  password: string;
  name: string;
  role: UserRole;
};

// Every field is optional: only the ones present are changed
// An admin can't change the password of another user
export type UpdateUserInput = Partial<Omit<CreateUserInput, "password">>;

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

    // The email is saved normalized, the rest as it comes
    const { email, ...rest } = input;
    const changes: Partial<NewUser> = { ...rest };
    if (email !== undefined) {
      changes.email = normalizeEmail(email);
    }

    const updated = await this.userRepository.update(target.id, changes);
    if (!updated) {
      throw new UserNotFoundError(id);
    }
    return toPublicUser(updated);
  }

  // Only for your own account. Whoever knew the old password must not stay logged in,
  // except in the session making the change
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    sessionId: string
  ): Promise<void> {
    assertValidPassword(newPassword);

    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundError(userId);
    }
    if (!(await this.passwordHasher.verify(currentPassword, user.password_hash))) {
      throw new WrongPasswordError();
    }

    const changes = { password_hash: await this.passwordHasher.hash(newPassword) };
    await this.userRepository.updateAndEndOtherSessions(user.id, changes, sessionId);
  }
}
