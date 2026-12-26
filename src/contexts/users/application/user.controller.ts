import type { Request, Response } from "express";
import type { CreateUserInput, UserService } from "#contexts/users/application/user.service.js";
import {
  parseBodyObject,
  parseEmail,
  parseName,
  parsePassword,
  parseRole,
} from "#contexts/users/application/user.validation.js";
import {
  EmailAlreadyExistsError,
  InvalidPasswordLengthError,
  UserNotFoundError,
} from "#contexts/users/domain/user.errors.js";
import { parseId } from "#utils/parse-id.js";

export class UserController {
  constructor(private userService: UserService) {}

  // requireAuth already loaded the user (without password_hash) from the token
  me(_req: Request, res: Response) {
    res.json(res.locals.user);
  }

  async findAll(_req: Request, res: Response) {
    const users = await this.userService.findAll();
    res.json(users);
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
}

function parseCreateBody(body: unknown): CreateUserInput {
  const data = parseBodyObject(body);

  return {
    email: parseEmail(data.email),
    password: parsePassword(data.password),
    name: parseName(data.name),
    role: data.role === undefined ? "member" : parseRole(data.role),
  };
}

// Known errors get their status, anything else is rethrown and ends up as a 500
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof UserNotFoundError) {
    res.status(404).json({ message: error.message });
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
