import { createSecret, formatRefreshToken, hashSecret } from "#contexts/users/application/refresh-token.js";
import type { TokenSigner } from "#contexts/users/application/token-signer.js";
import type { Session } from "#contexts/users/domain/session.entity.js";
import type { SessionRepository } from "#contexts/users/infrastructure/session.repository.contract.js";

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
