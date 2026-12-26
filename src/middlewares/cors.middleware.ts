import type { NextFunction, Request, Response } from "express";

const ALLOWED_METHODS = "GET, POST, PUT, PATCH, DELETE";
const ALLOWED_HEADERS = "Content-Type, Authorization";
const PREFLIGHT_MAX_AGE_SECONDS = "600";

// Tells the browser which other origins can read our responses
// It doesn't protect the data, that's what requireAuth is for
export function corsMiddleware(allowedOrigins: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    const isAllowed = origin !== undefined && allowedOrigins.includes(origin);

    // Caches must not reuse one origin's response for another
    res.vary("Origin");

    if (isAllowed) {
      res.setHeader("Access-Control-Allow-Origin", origin);
    }

    // The browser asks for permission before sending the real request
    const isPreflight =
      req.method === "OPTIONS" &&
      origin !== undefined &&
      req.headers["access-control-request-method"] !== undefined;

    if (isPreflight) {
      if (isAllowed) {
        res.setHeader("Access-Control-Allow-Methods", ALLOWED_METHODS);
        res.setHeader("Access-Control-Allow-Headers", ALLOWED_HEADERS);
        res.setHeader("Access-Control-Max-Age", PREFLIGHT_MAX_AGE_SECONDS);
      }
      // It has no token, so it must end here and not reach requireAuth
      res.sendStatus(204);
      return;
    }

    next();
  };
}
