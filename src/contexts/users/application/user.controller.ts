import type { Request, Response } from "express";
import type { UserService } from "#contexts/users/application/user.service.js";
import { UserNotFoundError } from "#contexts/users/domain/user.errors.js";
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
}

// Known errors get their status, anything else is rethrown and ends up as a 500
function handleServiceError(error: unknown, res: Response): void {
  if (error instanceof UserNotFoundError) {
    res.status(404).json({ message: error.message });
    return;
  }
  throw error;
}
