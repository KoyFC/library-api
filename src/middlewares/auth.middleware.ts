import type { NextFunction, Request, Response } from "express";
import type { Authenticator } from "#contexts/users/application/authenticator.contract.js";
import type { PublicUser, UserRole } from "#contexts/users/domain/user.entity.js";
import { InvalidTokenError } from "#contexts/users/domain/user.errors.js";
import { HttpError } from "#utils/http-error.js";

const BEARER_REGEX = /^Bearer +(\S+)$/i;

// Rejects with 401 unless the request has a valid "Authorization: Bearer <token>" header.
// The user is left in res.locals.user for whatever comes next.
export function requireAuth(authenticator: Authenticator) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.match(BEARER_REGEX)?.[1];
    if (!token) {
      throw new HttpError(401, "Authorization header must be: Bearer <token>");
    }

    try {
      res.locals.user = await authenticator.authenticate(token);
    } catch (error) {
      if (error instanceof InvalidTokenError) {
        throw new HttpError(401, error.message);
      }
      throw error;
    }

    next();
  };
}

// Goes after requireAuth
export function requireRole(role: UserRole) {
  // _req is unknown so it doesn't change how the route's params are typed
  return (_req: unknown, res: Response, next: NextFunction) => {
    const user = res.locals.user as PublicUser | undefined;
    if (user?.role !== role) {
      throw new HttpError(403, "You don't have permission to do this");
    }

    next();
  };
}
