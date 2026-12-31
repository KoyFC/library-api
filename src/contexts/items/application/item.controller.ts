import type { Request, Response } from "express";
import type { ItemService } from "#contexts/items/application/item.service.js";
import type { ItemFilters, ItemQuery, ItemSort, ItemType, ItemUpdate, NewItem } from "#contexts/items/domain/item.entity.js";
import {
  ItemNotFoundError,
  ItemNotHiddenError,
  ItemOnLoanError,
  StockBelowLoansError,
  StockChangedError,
} from "#contexts/items/domain/item.errors.js";
import type { PublicUser } from "#contexts/users/domain/user.entity.js";
import { HttpError } from "#utils/http-error.js";
import { parseBodyObject, parseId } from "#utils/request-parsers.js";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;
const MAX_OFFSET = 1_000_000;

export class ItemController {
  constructor(private itemService: ItemService) {}

  async findAll(req: Request, res: Response) {
    const query = parseItemQuery(req.query);
    // After parsing, so a member can't ask for hidden items
    if (!isAdmin(res)) {
      query.hidden = false;
    }
    res.json(await this.itemService.findPage(query));
  }

  async findById(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);

    try {
      const item = await this.itemService.findById(id, isAdmin(res));
      res.json(item);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async create(req: Request, res: Response) {
    const newItem = parseItemBody(req.body);

    try {
      const item = await this.itemService.create(newItem);
      res.status(201).json(item);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async update(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);
    const data = parseItemUpdate(req.body);

    try {
      const item = await this.itemService.update(id, data);
      res.json(item);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async hide(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);

    try {
      await this.itemService.hide(id);
      res.status(204).end();
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async restore(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);

    try {
      const item = await this.itemService.restore(id);
      res.json(item);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async deletePermanently(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);
    const force = parseForce(req.query.force);

    try {
      const actor = res.locals.user as PublicUser;
      await this.itemService.deletePermanently(id, force, actor.id);
      res.status(204).end();
    } catch (error) {
      handleServiceError(error, res);
    }
  }
}

// requireAuth already loaded the user with the current role
function isAdmin(res: Response): boolean {
  return (res.locals.user as PublicUser).role === "admin";
}

function parseForce(value: unknown): boolean {
  if (value !== undefined && value !== "true" && value !== "false") {
    throw new HttpError(400, 'force must be "true" or "false"');
  }
  return value === "true";
}

function isItemType(value: unknown): value is ItemType {
  return value === "book" || value === "game";
}

function isItemSort(value: unknown): value is ItemSort {
  return value === "title" || value === "creator" || value === "available" || value === "added";
}

function parseInteger(value: unknown, field: string, min: number, max: number): number {
  // Only digits, because Number() also accepts "", "1e3" or "0x10"
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!(number >= min && number <= max)) {
    throw new HttpError(400, `${field} must be an integer from ${min} to ${max}`);
  }
  return number;
}

function parseItemQuery(query: Request["query"]): ItemQuery {
  const { sort = "title", order = "asc", limit, offset } = query;

  if (!isItemSort(sort)) {
    throw new HttpError(400, 'sort must be "title", "creator", "available" or "added"');
  }
  if (order !== "asc" && order !== "desc") {
    throw new HttpError(400, 'order must be "asc" or "desc"');
  }

  return {
    ...parseFilters(query),
    sort,
    order,
    limit: limit === undefined ? DEFAULT_LIMIT : parseInteger(limit, "limit", 1, MAX_LIMIT),
    offset: offset === undefined ? 0 : parseInteger(offset, "offset", 0, MAX_OFFSET),
  };
}

function parseFilters(query: Request["query"]): ItemFilters {
  const { search, type, available, hidden } = query;
  const filters: ItemFilters = {};

  if (search !== undefined) {
    if (typeof search !== "string") {
      throw new HttpError(400, "search must be a string");
    }
    if (search.trim() !== "") {
      filters.search = search.trim();
    }
  }

  if (type !== undefined) {
    if (!isItemType(type)) {
      throw new HttpError(400, 'type must be "book" or "game"');
    }
    filters.type = type;
  }

  if (available !== undefined) {
    if (available !== "true" && available !== "false") {
      throw new HttpError(400, 'available must be "true" or "false"');
    }
    filters.available = available === "true";
  }

  if (hidden !== undefined) {
    if (hidden !== "true" && hidden !== "false") {
      throw new HttpError(400, 'hidden must be "true" or "false"');
    }
    filters.hidden = hidden === "true";
  }

  return filters;
}

function parseString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new HttpError(400, `${field} must be a non-empty string`);
  }
  return value.trim();
}

function parseCopies(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new HttpError(400, `${field} must be an integer greater than or equal to 0`);
  }
  return value;
}

function parseItemBody(body: unknown): NewItem {
  const data = parseBodyObject(body);

  if (!isItemType(data.type)) {
    throw new HttpError(400, 'type must be "book" or "game"');
  }

  if (data.description !== undefined && data.description !== null && typeof data.description !== "string") {
    throw new HttpError(400, "description must be a string or null");
  }

  return {
    type: data.type,
    title: parseString(data.title, "title"),
    creator: parseString(data.creator, "creator"),
    description: data.description ?? null,
    total_copies: parseCopies(data.total_copies, "total_copies"),
  };
}

function parseItemUpdate(body: unknown): ItemUpdate {
  const item = parseItemBody(body);
  const expected = parseBodyObject(body).expected_total_copies;

  return {
    ...item,
    expected_total_copies:
      expected === undefined || expected === null ? null : parseCopies(expected, "expected_total_copies"),
  };
}

// The only place that knows which HTTP status each service error means.
// Anything else is rethrown, so the error middleware turns it into a 500.
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof ItemNotFoundError) {
    res.status(404).json({ message: error.message });
    return;
  }
  if (
    error instanceof StockBelowLoansError ||
    error instanceof StockChangedError ||
    error instanceof ItemNotHiddenError ||
    error instanceof ItemOnLoanError
  ) {
    res.status(409).json({ message: error.message });
    return;
  }
  throw error;
}
