import { Router } from "express";
import type { UserController } from "#contexts/users/application/user.controller.js";
import type { Authenticator } from "#contexts/auth/application/authenticator.contract.js";
import { requireAuth, requireRole } from "#middlewares/auth.middleware.js";

export function userRoutes(userController: UserController, authenticator: Authenticator) {
  const router = Router();

  router.use(requireAuth(authenticator));

  // Lambdas so the controller methods keep their `this`
  // Any logged-in user. It goes before "/:id", or "me" would be read as an id.
  router.get("/me", (req, res) => userController.me(req, res));
  router.post("/me/password", (req, res) => userController.changePassword(req, res));

  // Everything below is for admins only
  router.use(requireRole("admin"));

  router.get("/", (req, res) => userController.findAll(req, res));
  router.get("/:id", (req, res) => userController.findById(req, res));
  router.post("/", (req, res) => userController.create(req, res));
  router.patch("/:id", (req, res) => userController.update(req, res));

  return router;
}
