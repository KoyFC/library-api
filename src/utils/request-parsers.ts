import { HttpError } from "#utils/http-error.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every id in the database is a UUID. Anything else is rejected here with a 400,
// before it reaches the database.
export function parseId(id: string): string {
  if (!UUID_REGEX.test(id)) {
    throw new HttpError(400, "id must be a valid uuid");
  }
  return id;
}

export function parseBodyObject(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Body must be a JSON object");
  }
  return body as Record<string, unknown>;
}
