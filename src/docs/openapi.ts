import type { OpenAPIV3_1 } from "openapi-types";
import { healthPaths } from "#docs/contexts/health.docs.js";

export const openApiDocument: OpenAPIV3_1.Document = {
  openapi: "3.1.0",
  info: { title: "Library API", version: "1.0.0" },
  paths: {
    ...healthPaths,
  },
};
