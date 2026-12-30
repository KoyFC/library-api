import express from "express";
import { ItemController } from "#contexts/items/application/item.controller.js";
import { ItemService } from "#contexts/items/application/item.service.js";
import { ItemPostgresRepository } from "#contexts/items/infrastructure/item.postgres.repository.js";
import { AuthController } from "#contexts/auth/application/auth.controller.js";
import { AuthService } from "#contexts/auth/application/auth.service.js";
import { JwtAuthenticator } from "#contexts/auth/application/jwt.authenticator.js";
import { PasswordHasher } from "#contexts/auth/infrastructure/password-hasher.js";
import { SessionService } from "#contexts/auth/application/session.service.js";
import { TokenSigner } from "#contexts/auth/infrastructure/token-signer.js";
import { UserController } from "#contexts/users/application/user.controller.js";
import { UserService } from "#contexts/users/application/user.service.js";
import { SessionPostgresRepository } from "#contexts/auth/infrastructure/session.postgres.repository.js";
import { UserPostgresRepository } from "#contexts/users/infrastructure/user.postgres.repository.js";
import { LoanController } from "#contexts/loans/application/loan.controller.js";
import { LoanService } from "#contexts/loans/application/loan.service.js";
import { LoanPostgresRepository } from "#contexts/loans/infrastructure/loan.postgres.repository.js";
import { createApp } from "#utils/create-app.js";
import { PostgresDatabaseSingleton } from "#utils/db.js";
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
const loanDays = Number(process.env.LOAN_DAYS ?? 14);
if (!Number.isInteger(loanDays) || loanDays < 1 || loanDays > 365) {
  throw new Error("LOAN_DAYS must be an integer from 1 to 365");
}
const maxActiveLoans = Number(process.env.MAX_ACTIVE_LOANS ?? 3);
if (!Number.isInteger(maxActiveLoans) || maxActiveLoans < 1 || maxActiveLoans > 100) {
  throw new Error("MAX_ACTIVE_LOANS must be an integer from 1 to 100");
}

const app = express();
// The only connection pool, passed to whoever needs the database
const db = PostgresDatabaseSingleton.getDB();

const itemRepository = new ItemPostgresRepository(db);
const itemService = new ItemService(itemRepository);
const itemController = new ItemController(itemService);

const userRepository = new UserPostgresRepository(db);
const tokenSigner = new TokenSigner(jwtSecret, jwtExpiresIn);
const passwordHasher = new PasswordHasher();
const sessionRepository = new SessionPostgresRepository(db);
const sessionService = new SessionService(sessionRepository, tokenSigner, refreshTokenDays);
const authService = new AuthService(userRepository, passwordHasher, sessionService);
const authController = new AuthController(authService, sessionService);
const authenticator = new JwtAuthenticator(userRepository, tokenSigner);
const userService = new UserService(userRepository, passwordHasher);
const userController = new UserController(userService);

const loanRepository = new LoanPostgresRepository(db);
const loanService = new LoanService(loanRepository, { loanDays, maxActiveLoans });
const loanController = new LoanController(loanService);

createApp(app, {
  db,
  itemController,
  authController,
  userController,
  loanController,
  loanService,
  authenticator,
  allowedOrigins,
});

// On Vercel the exported app is wrapped in a serverless function,
// so only open a port when running locally.
if (!process.env.VERCEL) {
  app.listen(port, () =>
    console.log(`API listening on http://localhost:${port}`),
  );
}

export default app;
