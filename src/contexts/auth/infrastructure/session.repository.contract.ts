import type { NewSession, Session, SessionRotation } from "#contexts/auth/domain/session.entity.js";

export interface SessionRepository {
  create(session: NewSession): Promise<Session>;
  /**
   * Replaces the refresh token hash and the expiry date
   *
   * @returns null if the session doesn't exist, has expired or currentHash is not the current one
   */
  rotate(id: string, currentHash: string, next: SessionRotation): Promise<Session | null>;
  /**
   * Deletes the session if hash is not the current one
   *
   * @returns Whether it deleted it
   */
  deleteIfReused(id: string, hash: string): Promise<boolean>;
  /** false if the session doesn't exist */
  delete(id: string): Promise<boolean>;
}
