import { Router } from "express";
import type { UserController } from "#contexts/users/application/user.controller.js";
import type { Authenticator } from "#contexts/users/application/authenticator.contract.js";
import { requireAuth, requireRole } from "#middlewares/auth.middleware.js";

export function userRoutes(userController: UserController, authenticator: Authenticator) {
  const router = Router();

  // Every route here is for admins only
  router.use(requireAuth(authenticator), requireRole("admin"));

  // Lambdas so the controller methods keep their `this`
  router.get("/", (req, res) => userController.findAll(req, res));
  router.get("/:id", (req, res) => userController.findById(req, res));

  return router;
}
