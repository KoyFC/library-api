import type { Request, Response } from "express";
import type { UserService } from "#contexts/users/application/user.service.js";

export class UserController {
  constructor(private userService: UserService) {}

  async findAll(_req: Request, res: Response) {
    const users = await this.userService.findAll();
    res.json(users);
  }
}
