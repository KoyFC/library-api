import type { IBaseProtocol, IDatabase } from "pg-promise";
import type { NewUser, User } from "#contexts/users/domain/user.entity.js";
import { EmailAlreadyExistsError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

const UNIQUE_VIOLATION = "23505";
const UPDATABLE_COLUMNS = ["email", "password_hash", "name", "role"] as const;

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === UNIQUE_VIOLATION;
}

export class UserPostgresRepository implements UserRepository {
  constructor(private db: IDatabase<unknown>) {}

  findAll(): Promise<User[]> {
    return this.db.any<User>("SELECT * FROM users ORDER BY created_at, id");
  }

  findById(id: string): Promise<User | null> {
    return this.db.oneOrNone<User>("SELECT * FROM users WHERE id = $1", [id]);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.db.oneOrNone<User>("SELECT * FROM users WHERE lower(email) = lower($1)", [email]);
  }

  async create(entity: NewUser): Promise<User> {
    // The unique index decides, so two sign-ups at once can't both win
    try {
      return await this.db.one<User>(
        `INSERT INTO users (email, password_hash, name, role)
         VALUES ($<email>, $<password_hash>, $<name>, $<role>)
         RETURNING *`,
        entity,
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new EmailAlreadyExistsError();
      }
      throw error;
    }
  }

  update(id: string, entity: Partial<NewUser>): Promise<User | null> {
    return updateUser(this.db, id, entity);
  }

  updateAndEndSessions(id: string, entity: Partial<NewUser>): Promise<User | null> {
    return this.db.tx(async (t) => { // Passes a transaction (t) to updateUser so both happen or neither does
      const user = await updateUser(t, id, entity);
      await t.none("DELETE FROM sessions WHERE user_id = $1", [id]);
      return user;
    });
  }

  delete(id: string): Promise<boolean> {
    return this.db.result(
      "DELETE FROM users WHERE id = $1",
      [id],
      (result) => result.rowCount > 0,
    );
  }
}

// db can be the database or a transaction
// Only the sent fields are written, so two updates at once don't undo each other
async function updateUser(db: IBaseProtocol<unknown>, id: string, entity: Partial<NewUser>): Promise<User | null> {
  // Column names come from this list, never from the client
  const columns = UPDATABLE_COLUMNS.filter((column) => entity[column] !== undefined);
  if (columns.length === 0) {
    return db.oneOrNone<User>("SELECT * FROM users WHERE id = $1", [id]);
  }
  const assignments = columns.map((column) => `${column} = $<${column}>`).join(", ");

  try {
    return await db.oneOrNone<User>(
      `UPDATE users SET ${assignments} WHERE id = $<id> RETURNING *`,
      { ...entity, id },
    );
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new EmailAlreadyExistsError();
    }
    throw error;
  }
}
