import type { Request, Response } from "express";
import { ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import type { LoanService } from "#contexts/loans/application/loan.service.js";
import { LoanConflictError, LoanNotFoundError } from "#contexts/loans/domain/loan.errors.js";
import type { PublicUser } from "#contexts/users/domain/user.entity.js";
import { HttpError } from "#utils/http-error.js";
import { parseBodyObject, parseId } from "#utils/request-parsers.js";

export class LoanController {
  constructor(private loanService: LoanService) {}

  async findMine(_req: Request, res: Response) {
    // requireAuth, in loan.routes.ts, loads it from the token before this runs
    const user = res.locals.user as PublicUser;
    res.json(await this.loanService.findByUser(user.id));
  }

  async borrow(req: Request, res: Response) {
    const itemId = parseBorrowBody(req.body);
    // From the token, never from the body, or anyone could borrow as someone else
    const user = res.locals.user as PublicUser;

    try {
      const loan = await this.loanService.borrow(user.id, itemId);
      res.status(201).json(loan);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async returnLoan(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);
    const actor = res.locals.user as PublicUser;

    try {
      res.json(await this.loanService.returnLoan(id, actor));
    } catch (error) {
      handleServiceError(error, res);
    }
  }
}

function parseBorrowBody(body: unknown): string {
  const { item_id } = parseBodyObject(body);
  if (typeof item_id !== "string") {
    throw new HttpError(400, "item_id must be a string");
  }
  return parseId(item_id);
}

// The only place that knows which HTTP status each service error means.
// Anything else is rethrown, so the error middleware turns it into a 500.
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof ItemNotFoundError || error instanceof LoanNotFoundError) {
    res.status(404).json({ message: error.message });
    return;
  }
  if (error instanceof LoanConflictError) {
    res.status(409).json({ message: error.message });
    return;
  }
  throw error;
}
