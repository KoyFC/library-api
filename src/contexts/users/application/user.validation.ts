import { isValidEmail } from "#contexts/users/domain/email.js";
import type { UserRole } from "#contexts/users/domain/user.entity.js";
import { HttpError } from "#utils/http-error.js";

// Shared by the auth and user controllers, so both check the fields the same way
const MAX_NAME_LENGTH = 100;

export function parseBodyObject(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Body must be a JSON object");
  }
  return body as Record<string, unknown>;
}

export function parseEmail(value: unknown): string {
  if (typeof value !== "string" || !isValidEmail(value.trim())) {
    throw new HttpError(400, "email must be a valid email address");
  }
  return value.trim();
}

// Passwords are not trimmed. Spaces can be part of them
export function parsePassword(value: unknown): string {
  if (typeof value !== "string" || value === "") {
    throw new HttpError(400, "password must be a non-empty string");
  }
  return value;
}

export function parseName(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "" || value.trim().length > MAX_NAME_LENGTH) {
    throw new HttpError(400, `name must be a non-empty string of up to ${MAX_NAME_LENGTH} characters`);
  }
  return value.trim();
}

export function parseRole(value: unknown): UserRole {
  if (value !== "member" && value !== "admin") {
    throw new HttpError(400, "role must be 'member' or 'admin'");
  }
  return value;
}
