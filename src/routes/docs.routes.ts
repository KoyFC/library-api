import { Router } from "express";
import { openApiDocument } from "#docs/openapi.js";
import { swaggerPage } from "#docs/swagger-page.js";

export function docsRoutes() {
  const router = Router();

  router.get("/", (_req, res) => {
    res.type("html").send(swaggerPage);
  });
  router.get("/openapi.json", (_req, res) => {
    res.json(openApiDocument);
  });

  return router;
}
