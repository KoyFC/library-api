export type Session = {
  id: string;
  user_id: string;
  token_hash: string;
  rotated_at: Date;
  expires_at: Date;
  created_at: Date;
};

// The database generates the other fields
export type NewSession = Pick<Session, "user_id" | "token_hash" | "expires_at">;
