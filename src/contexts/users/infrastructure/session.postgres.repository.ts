import type { IDatabase } from "pg-promise";
import type { NewSession, Session } from "#contexts/users/domain/session.entity.js";
import type { SessionRepository } from "#contexts/users/infrastructure/session.repository.contract.js";
import { PostgresDatabaseSingleton } from "#utils/db.js";

export class SessionPostgresRepository implements SessionRepository {
  private db: IDatabase<unknown>;

  constructor() {
    this.db = PostgresDatabaseSingleton.getDB();
  }

  async create(session: NewSession): Promise<Session> {
    // Each login cleans up that user's expired sessions, so they don't pile up
    await this.db.none("DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()", [session.user_id]);

    return this.db.one<Session>(
      `INSERT INTO sessions (user_id, token_hash, expires_at)
       VALUES ($<user_id>, $<token_hash>, $<expires_at>)
       RETURNING *`,
      session,
    );
  }
}
