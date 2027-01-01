import type { Request, Response } from "express";
import type { CreateUserInput, UpdateUserInput, UserService } from "#contexts/users/application/user.service.js";
import {
  parseEmail,
  parseName,
  parsePassword,
  parseRole
} from "#contexts/users/application/user.validation.js";
import { parseBodyObject, parseId, parseInteger } from "#utils/request-parsers.js";
import type { PublicUser, UserQuery } from "#contexts/users/domain/user.entity.js";
import {
  EmailAlreadyExistsError,
  InvalidPasswordLengthError,
  OwnRoleChangeError,
  UserNotFoundError
} from "#contexts/users/domain/user.errors.js";
import { HttpError } from "#utils/http-error.js";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;
const MAX_OFFSET = 1_000_000;

export class UserController {
  constructor(private userService: UserService) {}

  // requireAuth already loaded the user (without password_hash) from the token
  me(_req: Request, res: Response) {
    res.json(res.locals.user);
  }

  async findAll(req: Request, res: Response) {
    const query = parseUserQuery(req.query);
    res.json(await this.userService.findPage(query));
  }

  async findById(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);

    try {
      const user = await this.userService.findById(id);
      res.json(user);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async create(req: Request, res: Response) {
    const input = parseCreateBody(req.body);

    try {
      const user = await this.userService.create(input);
      res.status(201).json(user);
    } catch (error) {
      handleServiceError(error, res);
    }
  }

  async update(req: Request<{ id: string }>, res: Response) {
    const id = parseId(req.params.id);
    const input = parseUpdateBody(req.body);
    const actor = res.locals.user as PublicUser;

    try {
      const user = await this.userService.update(id, input, actor.id);
      res.json(user);
    } catch (error) {
      handleServiceError(error, res);
    }
  }
}

function parseUserQuery(query: Request["query"]): UserQuery {
  const { search, role, limit, offset } = query;

  const userQuery: UserQuery = {
    limit: limit === undefined ? DEFAULT_LIMIT : parseInteger(limit, "limit", 1, MAX_LIMIT),
    offset: offset === undefined ? 0 : parseInteger(offset, "offset", 0, MAX_OFFSET)
  };
  if (search !== undefined) {
    if (typeof search !== "string") {
      throw new HttpError(400, "search must be a string");
    }
    if (search.trim() !== "") {
      userQuery.search = search.trim();
    }
  }
  if (role !== undefined) {
    userQuery.role = parseRole(role);
  }

  return userQuery;
}

function parseCreateBody(body: unknown): CreateUserInput {
  const data = parseBodyObject(body);

  return {
    email: parseEmail(data.email),
    password: parsePassword(data.password),
    name: parseName(data.name),
    role: data.role === undefined ? "member" : parseRole(data.role)
  };
}

// Copies only the fields we allow, and only if they were sent
function parseUpdateBody(body: unknown): UpdateUserInput {
  const data = parseBodyObject(body);
  const input: UpdateUserInput = {};

  // Rejected out loud, so nobody thinks it was changed
  if (data.password !== undefined) {
    throw new HttpError(400, "Only the user can change their password");
  }

  if (data.email !== undefined) input.email = parseEmail(data.email);
  if (data.name !== undefined) input.name = parseName(data.name);
  if (data.role !== undefined) input.role = parseRole(data.role);

  if (Object.keys(input).length === 0) {
    throw new HttpError(400, "Send at least one of: email, name, role");
  }
  return input;
}

// Known errors get their status, anything else is rethrown and ends up as a 500
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof UserNotFoundError) {
    res.status(404).json({ message: error.message });
    return;
  }
  if (error instanceof OwnRoleChangeError) {
    res.status(403).json({ message: error.message });
    return;
  }
  if (error instanceof EmailAlreadyExistsError) {
    res.status(409).json({ message: error.message });
    return;
  }
  if (error instanceof InvalidPasswordLengthError) {
    res.status(400).json({ message: error.message });
    return;
  }
  throw error;
}
