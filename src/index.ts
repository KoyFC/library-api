import express from "express";
import { ItemController } from "#contexts/items/application/item.controller.js";
import { ItemService } from "#contexts/items/application/item.service.js";
import { ItemPostgresRepository } from "#contexts/items/infrastructure/item.postgres.repository.js";
import { AuthController } from "#contexts/users/application/auth.controller.js";
import { AuthService } from "#contexts/users/application/auth.service.js";
import { JwtAuthenticator } from "#contexts/users/application/jwt.authenticator.js";
import { PasswordHasher } from "#contexts/users/application/password-hasher.js";
import { SessionService } from "#contexts/users/application/session.service.js";
import { TokenSigner } from "#contexts/users/application/token-signer.js";
import { UserController } from "#contexts/users/application/user.controller.js";
import { UserService } from "#contexts/users/application/user.service.js";
import { SessionPostgresRepository } from "#contexts/users/infrastructure/session.postgres.repository.js";
import { UserPostgresRepository } from "#contexts/users/infrastructure/user.postgres.repository.js";
import { createApp } from "#utils/create-app.js";
import { parseOrigins } from "#utils/parse-origins.js";

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer from 1 to 65535");
}

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error("JWT_SECRET must be set and have at least 32 characters");
}
const jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? "15m";
const refreshTokenDays = Number(process.env.REFRESH_TOKEN_DAYS ?? 7);
if (!Number.isInteger(refreshTokenDays) || refreshTokenDays < 1 || refreshTokenDays > 365) {
  throw new Error("REFRESH_TOKEN_DAYS must be an integer from 1 to 365");
}
const allowedOrigins = parseOrigins(process.env.CORS_ORIGINS);

const app = express();

const itemRepository = new ItemPostgresRepository();
const itemService = new ItemService(itemRepository);
const itemController = new ItemController(itemService);

const userRepository = new UserPostgresRepository();
const tokenSigner = new TokenSigner(jwtSecret, jwtExpiresIn);
const passwordHasher = new PasswordHasher();
const sessionRepository = new SessionPostgresRepository();
const sessionService = new SessionService(sessionRepository, tokenSigner, refreshTokenDays);
const authService = new AuthService(userRepository, passwordHasher, sessionService);
const authController = new AuthController(authService);
const authenticator = new JwtAuthenticator(userRepository, tokenSigner);
const userService = new UserService(userRepository, passwordHasher);
const userController = new UserController(userService);

createApp(app, { itemController, authController, userController, authenticator, allowedOrigins });

// On Vercel the exported app is wrapped in a serverless function,
// so only open a port when running locally.
if (!process.env.VERCEL) {
  app.listen(port, () =>
    console.log(`API listening on http://localhost:${port}`),
  );
}

export default app;
