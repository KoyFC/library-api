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

/**
 * Reads a whole number from the query string
 *
 * @param value - Value of the parameter, which can be anything
 * @param field - Name of the parameter, for the error message
 * @param min - Lowest number allowed
 * @param max - Highest number allowed
 * @returns The number
 * @throws {HttpError} 400 if it isn't a whole number between min and max
 */
export function parseInteger(value: unknown, field: string, min: number, max: number): number {
  // Only digits, because Number() also accepts "", "1e3" or "0x10"
  const number = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!(number >= min && number <= max)) {
    throw new HttpError(400, `${field} must be an integer from ${min} to ${max}`);
  }
  return number;
}
