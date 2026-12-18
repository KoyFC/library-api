import { InvalidPasswordLengthError } from "#contexts/users/domain/user.errors.js";

const MIN_PASSWORD_LENGTH = 8;
// A cap so nobody makes us hash a huge string
const MAX_PASSWORD_LENGTH = 128;

export function assertValidPassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    throw new InvalidPasswordLengthError(MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH);
  }
}
