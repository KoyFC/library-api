import type { NextFunction, Request, Response } from "express";

export function errorMiddleware(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const message = err instanceof Error ? err.message : String(err);
  
  // TODO: Implement other status codes based on the error 

  console.error(err instanceof Error ? err.stack : err);
  res.status(500).json({ error: message });
}