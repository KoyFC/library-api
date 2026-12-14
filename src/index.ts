import express from "express";
import { PostgresDatabaseSingleton } from "./utils/db.js";

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535");
}

const app = express();

app.use(express.json());

app.get("/health", async (_req, res) => {
  try {
    await PostgresDatabaseSingleton.getDB().one("SELECT 1");
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ message: "Database unreachable" });
  }
});

// On Vercel the exported app is wrapped in a serverless function,
// so only open a port when running locally.
if (!process.env.VERCEL) {
  app.listen(port, () =>
    console.log(`API listening on http://localhost:${port}`),
  );
}

export default app;
