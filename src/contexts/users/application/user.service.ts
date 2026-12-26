import { type PublicUser, toPublicUser } from "#contexts/users/domain/user.entity.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

// What an admin can do with users
// Signup / login are in AuthService
export class UserService {
  constructor(private userRepository: UserRepository) {}

  async findAll(): Promise<PublicUser[]> {
    const users = await this.userRepository.findAll();
    return users.map(toPublicUser);
  }
}
