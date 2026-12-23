import { Router } from "express";
import type { AuthController } from "#contexts/users/application/auth.controller.js";

export function authRoutes(authController: AuthController) {
  const router = Router();

  // Lambdas so the controller methods keep their `this`
  router.post("/register", (req, res) => authController.register(req, res));
  router.post("/login", (req, res) => authController.login(req, res));

  return router;
}
