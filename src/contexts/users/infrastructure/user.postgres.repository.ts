import type { IDatabase } from "pg-promise";
import type { NewUser, User } from "#contexts/users/domain/user.entity.js";
import { EmailAlreadyExistsError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";
import { PostgresDatabaseSingleton } from "#utils/db.js";

const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === UNIQUE_VIOLATION;
}

export class UserPostgresRepository implements UserRepository {
  private db: IDatabase<unknown>;

  constructor() {
    this.db = PostgresDatabaseSingleton.getDB();
  }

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

  async update(id: string, entity: Partial<NewUser>): Promise<User | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const user: User = { ...existing, ...entity, id };

    try {
      return await this.db.oneOrNone<User>(
        `UPDATE users
         SET email = $<email>,
          password_hash = $<password_hash>,
          name = $<name>,
          role = $<role>
         WHERE id = $<id>
         RETURNING *`,
        user,
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new EmailAlreadyExistsError();
      }
      throw error;
    }
  }

  delete(id: string): Promise<boolean> {
    return this.db.result(
      "DELETE FROM users WHERE id = $1",
      [id],
      (result) => result.rowCount > 0,
    );
  }
}
