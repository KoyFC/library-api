export class EmailAlreadyExistsError extends Error {
  constructor() {
    super("Email is already registered");
    this.name = "EmailAlreadyExistsError";
  }
}

// Same message for a wrong email and a wrong password, so we don't reveal which emails exist
export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid email or password");
    this.name = "InvalidCredentialsError";
  }
}

export class InvalidTokenError extends Error {
  constructor() {
    super("Invalid or expired token");
    this.name = "InvalidTokenError";
  }
}

export class InvalidPasswordLengthError extends Error {
  constructor(minLength: number, maxLength: number) {
    super(`password must be between ${minLength} and ${maxLength} characters`);
    this.name = "InvalidPasswordLengthError";
  }
}

export class UserNotFoundError extends Error {
  constructor(id: string) {
    super(`User ${id} not found`);
    this.name = "UserNotFoundError";
  }
}

export class OwnRoleChangeError extends Error {
  constructor() {
    super("You can't change your own role");
    this.name = "OwnRoleChangeError";
  }
}
