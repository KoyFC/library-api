import type { IBaseProtocol, IDatabase } from "pg-promise";
import type { NewUser, User, UserFilters, UserQuery } from "#contexts/users/domain/user.entity.js";
import { EmailAlreadyExistsError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";
import { hasPostgresCode, UNIQUE_VIOLATION } from "#utils/postgres-error.js";

const UPDATABLE_COLUMNS = ["email", "password_hash", "name", "role"] as const;

// Shared by the list and the total, so they always match
function buildFilters(filters: UserFilters) {
  const conditions: string[] = [];

  if (filters.search) {
    conditions.push("(name ILIKE $<search> OR email ILIKE $<search>)");
  }
  if (filters.role) {
    conditions.push("role = $<role>");
  }

  return {
    where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    values: {
      // Escape \, % and _ so the user's input isn't treated as wildcards
      search: filters.search ? `%${filters.search.replace(/[\\%_]/g, "\\$&")}%` : null,
      role: filters.role ?? null
    }
  };
}

export class UserPostgresRepository implements UserRepository {
  constructor(private db: IDatabase<unknown>) {}

  findAll(query: UserQuery = {}): Promise<User[]> {
    const { where, values } = buildFilters(query);

    // id breaks ties, so a user is never on two pages. A null limit means no limit
    return this.db.any<User>(
      `SELECT * FROM users ${where}
       ORDER BY lower(name), id
       LIMIT $<limit> OFFSET $<offset>`,
      { ...values, limit: query.limit ?? null, offset: query.offset ?? 0 }
    );
  }

  async count(filters: UserFilters): Promise<number> {
    const { where, values } = buildFilters(filters);
    // ::int because count comes back as a string
    const { total } = await this.db.one<{ total: number }>(`SELECT count(*)::int AS total FROM users ${where}`, values);
    return total;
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
        entity
      );
    } catch (error) {
      if (hasPostgresCode(error, UNIQUE_VIOLATION)) {
        throw new EmailAlreadyExistsError();
      }
      throw error;
    }
  }

  update(id: string, entity: Partial<NewUser>): Promise<User | null> {
    return updateUser(this.db, id, entity);
  }

  updateAndEndOtherSessions(id: string, entity: Partial<NewUser>, keptSessionId: string): Promise<User | null> {
    return this.db.tx(async (t) => { // Passes a transaction (t) to updateUser so both happen or neither does
      const user = await updateUser(t, id, entity);
      await t.none("DELETE FROM sessions WHERE user_id = $1 AND id <> $2", [id, keptSessionId]);
      return user;
    });
  }

  delete(id: string): Promise<boolean> {
    return this.db.result(
      "DELETE FROM users WHERE id = $1",
      [id],
      (result) => result.rowCount > 0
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
      { ...entity, id }
    );
  } catch (error) {
    if (hasPostgresCode(error, UNIQUE_VIOLATION)) {
      throw new EmailAlreadyExistsError();
    }
    throw error;
  }
}
