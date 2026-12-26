import type { NextFunction, Request, Response } from "express";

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

    next();
  };
}
