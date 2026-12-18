import type { ItemController } from "#contexts/items/application/item.controller.js";
import { errorMiddleware } from "#middlewares/error.middleware.js";
import { healthRoutes } from "#routes/health.routes.js";
import { itemRoutes } from "#routes/item.routes.js";
import { type Express, json } from "express";

type Controllers = {
  itemController: ItemController;
};

export function createApp(app: Express, { itemController }: Controllers) {
  app.use(json());

  app.use("/health", healthRoutes());
  app.use("/items", itemRoutes(itemController));

  app.use(errorMiddleware);

  return app;
}
