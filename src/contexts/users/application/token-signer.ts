import { SignJWT, jwtVerify } from "jose";
import { InvalidTokenError } from "#contexts/users/domain/user.errors.js";

const ALGORITHM = "HS256";

export class TokenSigner {
  private key: Uint8Array;

  constructor(secret: string, private expiresIn: string) {
    this.key = new TextEncoder().encode(secret);
  }

  // The token only carries the user id: the role is read from the database on each request
  sign(userId: string): Promise<string> {
    return new SignJWT()
      .setProtectedHeader({ alg: ALGORITHM })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(this.expiresIn)
      .sign(this.key);
  }

  // Returns the user id, or throws InvalidTokenError for anything wrong with the token
  async verify(token: string): Promise<string> {
    try {
      const { payload } = await jwtVerify(token, this.key, { algorithms: [ALGORITHM] });
      if (!payload.sub) {
        throw new InvalidTokenError();
      }
      return payload.sub;
    } catch {
      throw new InvalidTokenError();
    }
  }
}
