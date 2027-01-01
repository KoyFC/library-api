export type UserRole = "member" | "admin";

export type User = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: UserRole;
  created_at: Date;
}

// Never send password_hash to a client
export type PublicUser = Omit<User, "password_hash">;

export type UserFilters = {
  search?: string;
  role?: UserRole;
};

export type UserQuery = UserFilters & {
  limit?: number;
  offset?: number;
};

export type UserPage = {
  users: PublicUser[];
  // Every user that matches the filters, not only this page
  total: number;
};

// The database generates id and created_at automatically
export type NewUser = Omit<User, "id" | "created_at">;

export function toPublicUser(user: User): PublicUser {
  const { password_hash: _passwordHash, ...publicUser } = user;
  return publicUser;
}
