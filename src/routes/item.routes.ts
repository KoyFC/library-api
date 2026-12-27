import { Router } from "express";
import type { ItemController } from "#contexts/items/application/item.controller.js";
import type { Authenticator } from "#contexts/auth/application/authenticator.contract.js";
import { requireAuth, requireRole } from "#middlewares/auth.middleware.js";

export function itemRoutes(itemController: ItemController, authenticator: Authenticator) {
  const router = Router();
  const adminOnly = requireRole("admin");

  // Every route needs a logged-in user. Only admins can change the catalog.
  router.use(requireAuth(authenticator));

  // Lambdas so the controller methods keep their `this`
  router.get("/", (req, res) => itemController.findAll(req, res));
  router.get("/:id", (req, res) => itemController.findById(req, res));
  router.post("/", adminOnly, (req, res) => itemController.create(req, res));
  router.put("/:id", adminOnly, (req, res) => itemController.update(req, res));
  router.delete("/:id", adminOnly, (req, res) => itemController.hide(req, res));
  router.post("/:id/restore", adminOnly, (req, res) => itemController.restore(req, res));
  // Its own route so repeating a normal delete never removes anything for good
  router.delete("/:id/permanent", adminOnly, (req, res) => itemController.deletePermanently(req, res));

  return router;
}
