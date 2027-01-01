import type { NewUser, User, UserFilters, UserQuery } from "#contexts/users/domain/user.entity.js";
import type { Repository } from "#contexts/shared/infrastructure/repository.contract.js";

export interface UserRepository extends Repository<User, NewUser, UserQuery> {
  /** How many users match the filters, ignoring pages */
  count(filters: UserFilters): Promise<number>;
  /** Emails are stored in lowercase, so callers pass them normalized */
  findByEmail(email: string): Promise<User | null>;
  /** Updates the user and closes their sessions except one. Both happen or neither does */
  updateAndEndOtherSessions(id: string, entity: Partial<NewUser>, keptSessionId: string): Promise<User | null>;
}
