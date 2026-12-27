import type { NewSession, Session, SessionRotation } from "#contexts/auth/domain/session.entity.js";

export interface SessionRepository {
  create(session: NewSession): Promise<Session>;
  // Returns null if the session doesn't exist, has expired or currentHash is not the current one
  rotate(id: string, currentHash: string, next: SessionRotation): Promise<Session | null>;
}
