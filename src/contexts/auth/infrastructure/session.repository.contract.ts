import type { NewSession, Session } from "#contexts/auth/domain/session.entity.js";

export interface SessionRepository {
  create(session: NewSession): Promise<Session>;
}
