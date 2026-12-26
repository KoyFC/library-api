import type { NewSession, Session } from "#contexts/users/domain/session.entity.js";

export interface SessionRepository {
  create(session: NewSession): Promise<Session>;
}
