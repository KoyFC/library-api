import { Router } from "express";
import type { LoanController } from "#contexts/loans/application/loan.controller.js";
import type { LoanService } from "#contexts/loans/application/loan.service.js";
import type { Authenticator } from "#contexts/auth/application/authenticator.contract.js";
import { requireAuth, requireRole } from "#middlewares/auth.middleware.js";
import { expireReservations } from "#middlewares/expire-reservations.middleware.js";

export function loanRoutes(loanController: LoanController, authenticator: Authenticator, loanService: LoanService) {
  const router = Router();

  // Admins can reserve too, so there is no role check
  router.use(requireAuth(authenticator));
  // Copies and reservations must be up to date for every route below
  router.use(expireReservations(loanService));

  // Lambdas so the controller methods keep their `this`
  router.get("/", requireRole("admin"), (req, res) => loanController.findAll(req, res));
  router.get("/me", (req, res) => loanController.findMine(req, res));
  router.post("/", (req, res) => loanController.reserve(req, res));
  router.post("/:id/actions", (req, res) => loanController.runAction(req, res));

  return router;
}
