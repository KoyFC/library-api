import { createSecret, formatRefreshToken, hashSecret, parseRefreshToken } from "#contexts/auth/infrastructure/refresh-token.js";
import type { TokenSigner } from "#contexts/auth/infrastructure/token-signer.js";
import { InvalidRefreshTokenError } from "#contexts/auth/domain/auth.errors.js";
import type { Session } from "#contexts/auth/domain/session.entity.js";
import type { SessionRepository } from "#contexts/auth/infrastructure/session.repository.contract.js";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export type SessionTokens = {
  token: string;
  refresh_token: string;
};

export class SessionService {
  constructor(
    private sessionRepository: SessionRepository,
    private tokenSigner: TokenSigner,
    private refreshTokenDays: number,
  ) {}

  async start(userId: string): Promise<SessionTokens> {
    const secret = createSecret();
    const session = await this.sessionRepository.create({
      user_id: userId,
      token_hash: hashSecret(secret),
      expires_at: this.nextExpiry(),
    });

    return this.issueTokens(session, secret);
  }

  async refresh(refreshToken: string): Promise<SessionTokens> {
    const current = parseRefreshToken(refreshToken);
    if (!current) {
      throw new InvalidRefreshTokenError();
    }

    const currentHash = hashSecret(current.secret);
    const secret = createSecret();
    const session = await this.sessionRepository.rotate(current.sessionId, currentHash, {
      token_hash: hashSecret(secret),
      expires_at: this.nextExpiry(),
    });
    if (!session) {
      // An old token means someone has a copy, so the session ends for everyone
      const reused = await this.sessionRepository.deleteIfReused(current.sessionId, currentHash);
      if (reused) {
        console.warn(`Refresh token reused, session ${current.sessionId} closed`);
      }
      throw new InvalidRefreshTokenError();
    }

    return this.issueTokens(session, secret);
  }

  // Only the session id is checked, so logging out works even with an old token
  async end(refreshToken: string): Promise<void> {
    const current = parseRefreshToken(refreshToken);
    if (current) {
      await this.sessionRepository.delete(current.sessionId);
    }
  }

  private nextExpiry(): Date {
    return new Date(Date.now() + this.refreshTokenDays * DAY_IN_MS);
  }

  private async issueTokens(session: Session, secret: string): Promise<SessionTokens> {
    return {
      token: await this.tokenSigner.sign(session.user_id),
      refresh_token: formatRefreshToken({ sessionId: session.id, secret }),
    };
  }
}
