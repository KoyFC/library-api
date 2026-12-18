import { Router } from "express";
import type { ItemController } from "#contexts/items/application/item.controller.js";

export function itemRoutes(itemController: ItemController) {
  const router = Router();

  // Lambdas so the controller methods keep their `this`
  router.get("/", (req, res) => itemController.findAll(req, res));
  router.get("/:id", (req, res) => itemController.findById(req, res));
  router.post("/", (req, res) => itemController.create(req, res));
  router.put("/:id", (req, res) => itemController.update(req, res));
  router.delete("/:id", (req, res) => itemController.delete(req, res));

  return router;
}
