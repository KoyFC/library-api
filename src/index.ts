import express from "express";
import { ItemController } from "#contexts/items/application/item.controller.js";
import { ItemService } from "#contexts/items/application/item.service.js";
import { ItemPostgresRepository } from "#contexts/items/infrastructure/item.postgres.repository.js";
import { createApp } from "#utils/create-app.js";

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535");
}

const app = express();

const itemRepository = new ItemPostgresRepository();
const itemService = new ItemService(itemRepository);
const itemController = new ItemController(itemService);

createApp(app, { itemController });

// On Vercel the exported app is wrapped in a serverless function,
// so only open a port when running locally.
if (!process.env.VERCEL) {
  app.listen(port, () =>
    console.log(`API listening on http://localhost:${port}`),
  );
}

export default app;
