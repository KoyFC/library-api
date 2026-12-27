import type { NewUser, User } from "#contexts/users/domain/user.entity.js";
import type { Repository } from "#contexts/shared/infrastructure/repository.contract.js";

export interface UserRepository extends Repository<User, NewUser> {
  // Emails are stored in lowercase, so callers pass them normalized
  findByEmail(email: string): Promise<User | null>;
  // Both happen or neither does
  updateAndEndSessions(id: string, entity: Partial<NewUser>): Promise<User | null>;
}
