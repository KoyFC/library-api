import { readFile } from "node:fs/promises";
import { PostgresDatabaseSingleton } from "#utils/db.js";

// Runs db-schema.sql (at the project root) against DATABASE_URI.
const db = PostgresDatabaseSingleton.getDB();

try {
  const schema = await readFile("db-schema.sql", "utf-8");
  await db.none(schema);
  console.log("Database schema is up to date");
} finally {
  // Without this the connection pool keeps the process alive.
  await db.$pool.end();
}
