import { Router } from "express";
import type { AuthController } from "#contexts/auth/application/auth.controller.js";

export function authRoutes(authController: AuthController) {
  const router = Router();

  // Lambdas so the controller methods keep their `this`
  router.post("/register", (req, res) => authController.register(req, res));
  router.post("/login", (req, res) => authController.login(req, res));
  router.post("/refresh", (req, res) => authController.refresh(req, res));
  router.post("/logout", (req, res) => authController.logout(req, res));

  return router;
}
