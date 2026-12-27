import type { IDatabase } from "pg-promise";
import type { NewSession, Session, SessionRotation } from "#contexts/auth/domain/session.entity.js";
import type { SessionRepository } from "#contexts/auth/infrastructure/session.repository.contract.js";

export class SessionPostgresRepository implements SessionRepository {
  constructor(private db: IDatabase<unknown>) {}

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

  // A single UPDATE, so two requests with the same token can't both win
  rotate(id: string, currentHash: string, next: SessionRotation): Promise<Session | null> {
    return this.db.oneOrNone<Session>(
      `UPDATE sessions
       SET token_hash = $<token_hash>, expires_at = $<expires_at>, rotated_at = now()
       WHERE id = $<id> AND token_hash = $<currentHash> AND expires_at > now()
       RETURNING *`,
      { ...next, id, currentHash },
    );
  }
}
