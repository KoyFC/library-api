import express from "express";
import { createApp } from "#utils/create-app.js";

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535");
}

const app = express();

createApp(app);

// On Vercel the exported app is wrapped in a serverless function,
// so only open a port when running locally.
if (!process.env.VERCEL) {
  app.listen(port, () =>
    console.log(`API listening on http://localhost:${port}`),
  );
}

export default app;
