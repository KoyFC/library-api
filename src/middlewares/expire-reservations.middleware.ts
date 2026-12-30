import type { NextFunction, Request, Response } from "express";
import type { LoanService } from "#contexts/loans/application/loan.service.js";

// There is no scheduler, so reservations are expired just before anything reads or uses them
export function expireReservations(loanService: LoanService) {
  return async (_req: Request, _res: Response, next: NextFunction) => {
    await loanService.expireReservations();
    next();
  };
}
