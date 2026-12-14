import type { NextFunction, Request, Response } from "express";

// Errors thrown by us (HttpError) or by Express/body-parser carry a numeric `status`.
function getClientErrorStatus(err: unknown): number | null {
  if (typeof err !== "object" || err === null || !("status" in err)) {
    return null;
  }
  const { status } = err;
  
  if (typeof status === "number" && status >= 400 && status < 500) {
    return status;
  }
  return null;
}

export function errorMiddleware(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const status = getClientErrorStatus(err);

  if (status !== null) {
    const message = err instanceof Error ? err.message : "Bad request";
    res.status(status).json({ message });
    return;
  }

  // The detail stays in the console; the client never sees it.
  console.error(err instanceof Error ? err.stack : err);
  res.status(500).json({ message: "Internal server error" });
}
