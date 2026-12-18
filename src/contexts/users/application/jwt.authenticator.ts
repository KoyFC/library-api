import type { Authenticator } from "#contexts/users/application/authenticator.contract.js";
import type { TokenSigner } from "#contexts/users/application/token-signer.js";
import { type PublicUser, toPublicUser } from "#contexts/users/domain/user.entity.js";
import { InvalidTokenError } from "#contexts/users/domain/user.errors.js";
import type { UserRepository } from "#contexts/users/infrastructure/user.repository.contract.js";

export class JwtAuthenticator implements Authenticator {
  constructor(
    private userRepository: UserRepository,
    private tokenSigner: TokenSigner,
  ) {}

  async authenticate(token: string): Promise<PublicUser> {
    const userId = await this.tokenSigner.verify(token);

    // Reading the user every time means a deleted or demoted user loses access right away
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new InvalidTokenError();
    }

    return toPublicUser(user);
  }
}
