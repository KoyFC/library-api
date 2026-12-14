import { errorMiddleware } from "#middlewares/error.middleware.js";
import { healthRoutes } from "#routes/health.routes.js";
import { type Express, json } from "express";

export function createApp(app: Express) {
  app.use(json());

  app.use("/health", healthRoutes());

  app.use(errorMiddleware);

  return app;
}
