// Turns "https://a.com, https://b.com" into a list
// A wrong origin would never match, so it stops the API instead of failing silently
export function parseOrigins(value: string | undefined): string[] {
  const origins = (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin !== "");

  if (origins.length === 0) {
    throw new Error("CORS_ORIGINS must have at least one origin, like http://localhost:4200");
  }

  for (const origin of origins) {
    if (!URL.canParse(origin) || new URL(origin).origin !== origin) {
      throw new Error(`CORS_ORIGINS has an invalid origin: "${origin}". Use only protocol, host and port, like http://localhost:4200`);
    }
  }

  return origins;
}
