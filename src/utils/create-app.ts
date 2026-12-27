import type { ItemController } from "#contexts/items/application/item.controller.js";
import type { AuthController } from "#contexts/auth/application/auth.controller.js";
import type { Authenticator } from "#contexts/auth/application/authenticator.contract.js";
import type { UserController } from "#contexts/users/application/user.controller.js";
import type { LoanController } from "#contexts/loans/application/loan.controller.js";
import { corsMiddleware } from "#middlewares/cors.middleware.js";
import { errorMiddleware } from "#middlewares/error.middleware.js";
import { authRoutes } from "#routes/auth.routes.js";
import { docsRoutes } from "#routes/docs.routes.js";
import { healthRoutes } from "#routes/health.routes.js";
import { itemRoutes } from "#routes/item.routes.js";
import { loanRoutes } from "#routes/loan.routes.js";
import { userRoutes } from "#routes/user.routes.js";
import { type Express, json } from "express";
import type { IDatabase } from "pg-promise";

type Dependencies = {
  db: IDatabase<unknown>;
  itemController: ItemController;
  authController: AuthController;
  userController: UserController;
  loanController: LoanController;
  authenticator: Authenticator;
  allowedOrigins: string[];
};

export function createApp(app: Express, deps: Dependencies) {
  // Goes first so error responses also carry the CORS headers
  app.use(corsMiddleware(deps.allowedOrigins));
  app.use(json());

  app.use("/docs", docsRoutes());
  app.use("/health", healthRoutes(deps.db));
  app.use("/auth", authRoutes(deps.authController));
  app.use("/items", itemRoutes(deps.itemController, deps.authenticator));
  app.use("/users", userRoutes(deps.userController, deps.authenticator));
  app.use("/loans", loanRoutes(deps.loanController, deps.authenticator));

  app.use(errorMiddleware);

  return app;
}
