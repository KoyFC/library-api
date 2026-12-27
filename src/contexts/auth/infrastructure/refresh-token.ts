import { createHash, randomBytes } from "node:crypto";

// The client receives "<session id>.<secret>"
// The id finds the session, the secret proves the token is the current one
export type RefreshToken = {
  sessionId: string;
  secret: string;
};

const REFRESH_TOKEN_REGEX =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.([A-Za-z0-9_-]{43})$/;

// 32 random bytes are always 43 characters in base64url
export function createSecret(): string {
  return randomBytes(32).toString("base64url");
}

// Only the hash is stored, so reading the database is not enough to use a session
export function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

export function formatRefreshToken({ sessionId, secret }: RefreshToken): string {
  return `${sessionId}.${secret}`;
}

// Returns null if the format is wrong, so a bad id never reaches the database
export function parseRefreshToken(value: string): RefreshToken | null {
  const match = value.match(REFRESH_TOKEN_REGEX);
  const sessionId = match?.[1];
  const secret = match?.[2];
  if (!sessionId || !secret) {
    return null;
  }
  return { sessionId, secret };
}
