import type { Request, Response } from "express";
import type { ItemService, UpdateItemInput } from "#contexts/items/application/item.service.js";
import type { ItemFilters, ItemType, NewItem } from "#contexts/items/domain/item.entity.js";
import { InvalidStockError, ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import { HttpError } from "#utils/http-error.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ItemController {
  constructor(private itemService: ItemService) {}

  async findAll(req: Request, res: Response) {
    const items = await this.itemService.findAll(parseFilters(req.query));
    res.json(items);
  }

  async findById(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);

    try {
      const item = await this.itemService.findById(id);
      res.json(item);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async create(req: Request, res: Response) {
    const data = parseItemBody(req.body);
    const newItem: NewItem = {
      ...data,
      available_copies: data.available_copies ?? data.total_copies,
    };

    try {
      const item = await this.itemService.create(newItem);
      res.status(201).json(item);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async update(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);
    const data = parseItemBody(req.body);

    try {
      const item = await this.itemService.update(id, data);
      res.json(item);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async delete(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);

    try {
      await this.itemService.delete(id);
      res.status(204).end();
    } catch (error) {
      handleServiceError(error, res);
    }
  }
}

function isItemType(value: unknown): value is ItemType {
  return value === "book" || value === "game";
}

// Postgres fails with a 500 if the uuid column gets a malformed id, so we check it first
function parseId(id: string): string {
  if (!UUID_REGEX.test(id)) {
    throw new HttpError(400, "id must be a valid uuid");
  }
  return id;
}

function parseFilters(query: Request["query"]): ItemFilters {
  const { search, type, available } = query;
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

function parseItemBody(body: unknown): UpdateItemInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Body must be a JSON object");
  }
  const data = body as Record<string, unknown>;

  if (!isItemType(data.type)) {
    throw new HttpError(400, 'type must be "book" or "game"');
  }

  if (data.description !== undefined && data.description !== null && typeof data.description !== "string") {
    throw new HttpError(400, "description must be a string or null");
  }

  const item: UpdateItemInput = {
    type: data.type,
    title: parseString(data.title, "title"),
    creator: parseString(data.creator, "creator"),
    description: data.description ?? null,
    total_copies: parseCopies(data.total_copies, "total_copies"),
  }

  // Only set the key when it comes, because of exactOptionalPropertyTypes
  if (data.available_copies !== undefined) {
    item.available_copies = parseCopies(data.available_copies, "available_copies");
  }

  return item;
}

// The only place that knows which HTTP status each service error means.
// Anything else is rethrown, so the error middleware turns it into a 500.
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof ItemNotFoundError) {
    res.status(404).json({ message: error.message });
    return;
  }
  if (error instanceof InvalidStockError) {
    res.status(400).json({ message: error.message });
    return;
  }
  throw error;
}
