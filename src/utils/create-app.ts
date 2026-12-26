import type { ItemController } from "#contexts/items/application/item.controller.js";
import type { AuthController } from "#contexts/users/application/auth.controller.js";
import type { Authenticator } from "#contexts/users/application/authenticator.contract.js";
import type { UserController } from "#contexts/users/application/user.controller.js";
import { corsMiddleware } from "#middlewares/cors.middleware.js";
import { errorMiddleware } from "#middlewares/error.middleware.js";
import { authRoutes } from "#routes/auth.routes.js";
import { healthRoutes } from "#routes/health.routes.js";
import { itemRoutes } from "#routes/item.routes.js";
import { userRoutes } from "#routes/user.routes.js";
import { type Express, json } from "express";

type Dependencies = {
  itemController: ItemController;
  authController: AuthController;
  userController: UserController;
  authenticator: Authenticator;
  allowedOrigins: string[];
};

export function createApp(app: Express, { itemController, authController, userController, authenticator, allowedOrigins }: Dependencies) {
  // Goes first so error responses also carry the CORS headers
  app.use(corsMiddleware(allowedOrigins));
  app.use(json());

  app.use("/health", healthRoutes());
  app.use("/auth", authRoutes(authController));
  app.use("/items", itemRoutes(itemController, authenticator));
  app.use("/users", userRoutes(userController, authenticator));

  app.use(errorMiddleware);

  return app;
}
