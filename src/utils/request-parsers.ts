import { HttpError } from "#utils/http-error.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Checks an id before it reaches the database, where every id is a UUID
 *
 * @param id - Text to check, usually from the URL
 * @returns The same id
 * @throws {HttpError} 400 if it isn't a UUID
 */
export function parseId(id: string): string {
  if (!UUID_REGEX.test(id)) {
    throw new HttpError(400, "id must be a valid uuid");
  }
  return id;
}

/**
 * Checks that a request body is a JSON object, so its fields can be read
 *
 * @param body - `req.body`, which can be anything the client sent
 * @returns The body, with every field still unchecked
 * @throws {HttpError} 400 if it's an array, null or not an object
 */
export function parseBodyObject(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "Body must be a JSON object");
  }
  return body as Record<string, unknown>;
}
