import { Router } from "express";
import { PostgresDatabaseSingleton } from "#utils/db.js";

export function healthRoutes() {
  const router = Router();
  
  router.get("/", async (_req, res) => {
    try {
      await PostgresDatabaseSingleton.getDB().one("SELECT 1");
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ message: "Database unreachable" });
    }
  });

  return router;
}
