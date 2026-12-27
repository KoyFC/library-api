import type { Request, Response } from "express";
import type { AuthService, RegisterInput } from "#contexts/auth/application/auth.service.js";
import {
  parseEmail,
  parseName,
  parsePassword,
} from "#contexts/users/application/user.validation.js";
import { parseBodyObject } from "#utils/request-parsers.js";
import type { SessionService } from "#contexts/auth/application/session.service.js";
import { InvalidCredentialsError, InvalidRefreshTokenError } from "#contexts/auth/domain/auth.errors.js";
import { EmailAlreadyExistsError, InvalidPasswordLengthError } from "#contexts/users/domain/user.errors.js";
import { HttpError } from "#utils/http-error.js";

export class AuthController {
  constructor(
    private authService: AuthService,
    private sessionService: SessionService,
  ) {}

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

  async refresh(req: Request, res: Response) {
    const refreshToken = parseRefreshBody(req.body);

    try {
      const tokens = await this.sessionService.refresh(refreshToken);
      res.json(tokens);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  // Always 204, so the answer doesn't reveal whether the token was valid
  async logout(req: Request, res: Response) {
    await this.sessionService.end(parseRefreshBody(req.body));
    res.status(204).end();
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

function parseRefreshBody(body: unknown): string {
  const { refresh_token } = parseBodyObject(body);
  if (typeof refresh_token !== "string" || refresh_token === "") {
    throw new HttpError(400, "refresh_token must be a non-empty string");
  }
  return refresh_token;
}

// The only place that knows which HTTP status each auth error means.
// Anything else is rethrown, so the error middleware turns it into a 500.
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof EmailAlreadyExistsError) {
    res.status(409).json({ message: error.message });
    return;
  }
  if (error instanceof InvalidCredentialsError || error instanceof InvalidRefreshTokenError) {
    res.status(401).json({ message: error.message });
    return;
  }
  if (error instanceof InvalidPasswordLengthError) {
    res.status(400).json({ message: error.message });
    return;
  }
  throw error;
}
