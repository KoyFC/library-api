import type { Request, Response } from "express";
import type { AuthService, RegisterInput } from "#contexts/users/application/auth.service.js";
import { isValidEmail } from "#contexts/users/domain/email.js";
import {
  EmailAlreadyExistsError,
  InvalidCredentialsError,
  InvalidPasswordLengthError,
} from "#contexts/users/domain/user.errors.js";
import { HttpError } from "#utils/http-error.js";

const MAX_NAME_LENGTH = 100;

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

function parseBodyObject(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Body must be a JSON object");
  }
  return body as Record<string, unknown>;
}

function parseEmail(value: unknown): string {
  if (typeof value !== "string" || !isValidEmail(value.trim())) {
    throw new HttpError(400, "email must be a valid email address");
  }
  return value.trim();
}

// Passwords are not trimmed: spaces can be part of them
function parsePassword(value: unknown): string {
  if (typeof value !== "string" || value === "") {
    throw new HttpError(400, "password must be a non-empty string");
  }
  return value;
}

function parseName(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "" || value.trim().length > MAX_NAME_LENGTH) {
    throw new HttpError(400, `name must be a non-empty string of up to ${MAX_NAME_LENGTH} characters`);
  }
  return value.trim();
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
