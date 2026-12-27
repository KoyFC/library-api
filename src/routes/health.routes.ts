import { Router } from "express";
import type { IDatabase } from "pg-promise";

export function healthRoutes(db: IDatabase<unknown>) {
  const router = Router();
  
  router.get("/", async (_req, res) => {
    try {
      await db.one("SELECT 1");
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ message: "Database unreachable" });
    }
  });

  return router;
}
