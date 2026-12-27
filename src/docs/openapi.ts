import type { OpenAPIV3_1 } from "openapi-types";
import { authPaths } from "#docs/contexts/auth.docs.js";
import { healthPaths } from "#docs/contexts/health.docs.js";
import { bearerAuth, errorSchema } from "#docs/contexts/shared.docs.js";
import { userSchema } from "#docs/contexts/users.docs.js";

export const openApiDocument: OpenAPIV3_1.Document = {
  openapi: "3.1.0",
  info: { title: "Library API", version: "1.0.0" },
  // Every route needs the token unless it says `security: []`
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: { bearerAuth },
    schemas: { Error: errorSchema, User: userSchema },
  },
  // Safe: DocsPaths already checked every operation
  paths: {
    ...healthPaths,
    ...authPaths,
  } as OpenAPIV3_1.PathsObject,
};
