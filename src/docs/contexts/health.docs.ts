import type { OpenAPIV3_1 } from "openapi-types";
import { type DocsPaths, errorResponse, jsonContent } from "#docs/contexts/shared.docs.js";

export const healthPaths: DocsPaths = {
  "/health": {
    get: {
      tags: ["Health"],
      summary: "Check that the API and the database are up",
      security: [],
      responses: {
        200: {
          description: "Everything works",
          content: jsonContent({
            type: "object",
            required: ["status"],
            properties: { status: { type: "string", enum: ["ok"] } },
          }),
        },
        503: errorResponse("The database is unreachable"),
      },
    },
  },
};
