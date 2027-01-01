export class EmailAlreadyExistsError extends Error {
  constructor() {
    super("Email is already registered");
    this.name = "EmailAlreadyExistsError";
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

export class WrongPasswordError extends Error {
  constructor() {
    super("The current password is wrong");
    this.name = "WrongPasswordError";
  }
}
