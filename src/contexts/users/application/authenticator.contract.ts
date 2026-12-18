import type { PublicUser } from "#contexts/users/domain/user.entity.js";

// What the auth middleware needs from any login system.
// To use Supabase Auth, implement this and switch it in src/index.ts.
export interface Authenticator {
  // Returns the user behind the token, or throws InvalidTokenError
  authenticate(token: string): Promise<PublicUser>;
}
