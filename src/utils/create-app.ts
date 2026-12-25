import type { ItemController } from "#contexts/items/application/item.controller.js";
import type { AuthController } from "#contexts/users/application/auth.controller.js";
import type { Authenticator } from "#contexts/users/application/authenticator.contract.js";
import { requireAuth } from "#middlewares/auth.middleware.js";
import { errorMiddleware } from "#middlewares/error.middleware.js";
import { authRoutes } from "#routes/auth.routes.js";
import { healthRoutes } from "#routes/health.routes.js";
import { itemRoutes } from "#routes/item.routes.js";
import { type Express, json } from "express";

type Dependencies = {
  itemController: ItemController;
  authController: AuthController;
  authenticator: Authenticator;
};

export function createApp(app: Express, { itemController, authController, authenticator }: Dependencies) {
  app.use(json());

  app.use("/health", healthRoutes());
  app.use("/auth", authRoutes(authController));
  app.use("/items", itemRoutes(itemController, requireAuth(authenticator)));

  app.use(errorMiddleware);

  return app;
}
