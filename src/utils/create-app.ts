import type { ItemController } from "#contexts/items/application/item.controller.js";
import type { AuthController } from "#contexts/users/application/auth.controller.js";
import { errorMiddleware } from "#middlewares/error.middleware.js";
import { authRoutes } from "#routes/auth.routes.js";
import { healthRoutes } from "#routes/health.routes.js";
import { itemRoutes } from "#routes/item.routes.js";
import { type Express, json } from "express";

type Controllers = {
  itemController: ItemController;
  authController: AuthController;
};

export function createApp(app: Express, { itemController, authController }: Controllers) {
  app.use(json());

  app.use("/health", healthRoutes());
  app.use("/auth", authRoutes(authController));
  app.use("/items", itemRoutes(itemController));

  app.use(errorMiddleware);

  return app;
}
