import type { OpenAPIV3_1 } from "openapi-types";

export const healthPaths: OpenAPIV3_1.PathsObject = {
  "/health": {
    get: {
      tags: ["Health"],
      summary: "Check that the API and the database are up",
      responses: {
        200: { description: "Everything works" },
        503: { description: "The database is unreachable" },
      },
    },
  },
};
