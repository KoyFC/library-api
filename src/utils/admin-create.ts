import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { AuthService } from "#contexts/users/application/auth.service.js";
import { PasswordHasher } from "#contexts/users/application/password-hasher.js";
import { TokenSigner } from "#contexts/users/application/token-signer.js";
import { isValidEmail } from "#contexts/users/domain/email.js";
import { UserPostgresRepository } from "#contexts/users/infrastructure/user.postgres.repository.js";
import { PostgresDatabaseSingleton } from "#utils/db.js";

// Creates an admin, or promotes a registered user. Run it with: npm run admin:create

// Lets us hide the password while it is typed
let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) {
      process.stdout.write(chunk);
    }
    callback();
  },
});

const readline = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY === true });
const lines = readline[Symbol.asyncIterator]();

async function ask(question: string, hidden = false): Promise<string> {
  // readline needs to know the prompt, or Backspace redraws the line with "> "
  readline.setPrompt(question);
  process.stdout.write(question);
  muted = hidden;
  const { value } = await lines.next();
  muted = false;
  if (hidden) {
    process.stdout.write("\n");
  }
  return value ?? "";
}

const db = PostgresDatabaseSingleton.getDB();
// This script never signs tokens, so the signer's secret is not used
const authService = new AuthService(new UserPostgresRepository(), new PasswordHasher(), new TokenSigner("unused", "1h"));

try {
  const email = (await ask("Email: ")).trim();
  if (!isValidEmail(email)) {
    throw new Error("email must be a valid email address");
  }

  const promoted = await authService.promoteToAdmin(email);
  if (promoted) {
    console.log(`${promoted.email} is now an admin (name and password unchanged)`);
  } else {
    const name = (await ask("Name: ")).trim();
    if (name === "") {
      throw new Error("name must not be empty");
    }
    const password = await ask("Password: ", true);
    const admin = await authService.createAdmin({ email, name, password });
    console.log(`Admin ${admin.email} created`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  readline.close();
  // Without this the connection pool keeps the process alive.
  await db.$pool.end();
}
