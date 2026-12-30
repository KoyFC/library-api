import type { Request, Response } from "express";
import { ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import type { LoanService } from "#contexts/loans/application/loan.service.js";
import { LOAN_ACTION_NAMES, LOAN_ACTIONS, type LoanActionName } from "#contexts/loans/domain/loan-actions.js";
import { LOAN_STATUSES, type LoanFilters, type LoanStatusFilter } from "#contexts/loans/domain/loan.entity.js";
import { LoanActionForbiddenError, LoanConflictError, LoanNotFoundError } from "#contexts/loans/domain/loan.errors.js";
import type { PublicUser } from "#contexts/users/domain/user.entity.js";
import { HttpError } from "#utils/http-error.js";
import { parseBodyObject, parseId } from "#utils/request-parsers.js";

const MAX_REASON_LENGTH = 500;

export class LoanController {
  constructor(private loanService: LoanService) {}

  async findAll(req: Request, res: Response) {
    res.json(await this.loanService.findAll(parseFilters(req.query)));
  }

  async findMine(_req: Request, res: Response) {
    // requireAuth, in loan.routes.ts, loads it from the token before this runs
    const user = res.locals.user as PublicUser;
    res.json(await this.loanService.findByUser(user.id));
  }

  async reserve(req: Request, res: Response) {
    const itemId = parseBorrowBody(req.body);
    // From the token, never from the body, or anyone could reserve as someone else
    const user = res.locals.user as PublicUser;

    try {
      const loan = await this.loanService.reserve(user.id, itemId);
      res.status(201).json(loan);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async runAction(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);
    const name = parseAction(req.body);
    const reason = parseReason(req.body, name);
    const user = res.locals.user as PublicUser;

    try {
      res.json(await this.loanService.runAction(id, name, user, reason));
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

function parseAction(body: unknown): LoanActionName {
  const action = (body as { action?: unknown } | undefined)?.action;
  const name = LOAN_ACTION_NAMES.find((candidate) => candidate === action);
  if (!name) {
    throw new HttpError(400, `action must be one of: ${LOAN_ACTION_NAMES.join(", ")}`);
  }
  return name;
}

// Only kept for the actions that ask for it
function parseReason(body: unknown, name: LoanActionName): string | undefined {
  if (!LOAN_ACTIONS[name].needsReason) return undefined;

  const reason = (body as { reason?: unknown } | undefined)?.reason;
  const text = typeof reason === "string" ? reason.trim() : "";
  if (!text || text.length > MAX_REASON_LENGTH) {
    throw new HttpError(400, `reason is required, up to ${MAX_REASON_LENGTH} characters`);
  }
  return text;
}

function parseFilters(query: Request["query"]): LoanFilters {
  const { user_id, status } = query;
  const filters: LoanFilters = {};

  if (user_id !== undefined) {
    if (typeof user_id !== "string") {
      throw new HttpError(400, "user_id must be a string");
    }
    filters.user_id = parseId(user_id);
  }
  if (status !== undefined) {
    if (!isStatusFilter(status)) {
      throw new HttpError(400, `status must be one of: overdue, ${LOAN_STATUSES.join(", ")}`);
    }
    filters.status = status;
  }
  return filters;
}

function parseBorrowBody(body: unknown): string {
  const { item_id } = parseBodyObject(body);
  if (typeof item_id !== "string") {
    throw new HttpError(400, "item_id must be a string");
  }
  return parseId(item_id);
}

function isStatusFilter(value: unknown): value is LoanStatusFilter {
  return value === "overdue" || LOAN_STATUSES.some((status) => status === value);
}

// The only place that knows which HTTP status each service error means.
// Anything else is rethrown, so the error middleware turns it into a 500.
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof ItemNotFoundError || error instanceof LoanNotFoundError) {
    res.status(404).json({ message: error.message });
    return;
  }
  if (error instanceof LoanActionForbiddenError) {
    res.status(403).json({ message: error.message });
    return;
  }
  if (error instanceof LoanConflictError) {
    res.status(409).json({ message: error.message });
    return;
  }
  throw error;
}
