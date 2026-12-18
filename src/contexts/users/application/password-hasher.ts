import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Stored as "scrypt$N$r$p$salt$hash", so the cost can change later without breaking old hashes
const COST = { N: 16384, r: 8, p: 1 };
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

function deriveKey(password: string, salt: Buffer, params: typeof COST): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, params, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });
}

export class PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH);
    const key = await deriveKey(password, salt, COST);
    return ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64"), key.toString("base64")].join("$");
  }

  async verify(password: string, stored: string): Promise<boolean> {
    const [scheme, n, r, p, salt, hash] = stored.split("$");
    if (scheme !== "scrypt" || !n || !r || !p || !salt || !hash) {
      return false;
    }

    const expected = Buffer.from(hash, "base64");
    const actual = await deriveKey(password, Buffer.from(salt, "base64"), {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });

    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  // Does the same work as verify, for emails that don't exist, so the response time doesn't give them away
  async spendTime(password: string): Promise<void> {
    await deriveKey(password, Buffer.alloc(SALT_LENGTH), COST);
  }
}
