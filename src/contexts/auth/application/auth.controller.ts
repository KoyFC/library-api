import type { Request, Response } from "express";
import type { AuthService, RegisterInput } from "#contexts/auth/application/auth.service.js";
import {
  parseBodyObject,
  parseEmail,
  parseName,
  parsePassword,
} from "#contexts/users/application/user.validation.js";
import { InvalidCredentialsError } from "#contexts/auth/domain/auth.errors.js";
import { EmailAlreadyExistsError, InvalidPasswordLengthError } from "#contexts/users/domain/user.errors.js";
import { HttpError } from "#utils/http-error.js";

export class AuthController {
  constructor(private authService: AuthService) {}

  async register(req: Request, res: Response) {
    const input = parseRegisterBody(req.body);

    try {
      const user = await this.authService.register(input);
      res.status(201).json(user);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async login(req: Request, res: Response) {
    const { email, password } = parseLoginBody(req.body);

    try {
      const result = await this.authService.login(email, password);
      res.json(result);
    } catch (error) {
      handleServiceError(error, res);
    }
  }
}

function parseRegisterBody(body: unknown): RegisterInput {
  const data = parseBodyObject(body);

  return {
    email: parseEmail(data.email),
    password: parsePassword(data.password),
    name: parseName(data.name),
  };
}

function parseLoginBody(body: unknown): { email: string; password: string } {
  const data = parseBodyObject(body);

  return {
    email: parseEmail(data.email),
    password: parsePassword(data.password),
  };
}

// The only place that knows which HTTP status each auth error means.
// Anything else is rethrown, so the error middleware turns it into a 500.
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof EmailAlreadyExistsError) {
    res.status(409).json({ message: error.message });
    return;
  }
  if (error instanceof InvalidCredentialsError) {
    res.status(401).json({ message: error.message });
    return;
  }
  if (error instanceof InvalidPasswordLengthError) {
    res.status(400).json({ message: error.message });
    return;
  }
  throw error;
}
