import type { Express, Router } from "express";
import { openApiDocument } from "#docs/openapi.js";
import { createApp } from "#utils/create-app.js";

// Fails if the documented routes and the real ones differ. Run it with: npm run docs:check
const realRoutes = new Set<string>();

// Stands in for the Express app and only notes what gets mounted
const fakeApp = {
  use(prefix: unknown, router?: Router) {
    // Middlewares like cors come without a prefix, and /docs doesn't document itself
    if (typeof prefix !== "string" || prefix === "/docs" || !router) {
      return;
    }
    for (const { route, handle } of router.stack) {
      // A router inside a router would be skipped without any warning
      if (!route && "stack" in handle) {
        throw new Error(`check-docs can't read the routers nested in ${prefix}`);
      }
      if (!route) {
        continue;
      }
      // Express writes /items/:id and OpenAPI writes /items/{id}
      const path = `${prefix}${route.path}`.replace(/\/$/, "").replace(/:(\w+)/g, "{$1}");
      for (const { method } of route.stack) {
        realRoutes.add(`${method.toUpperCase()} ${path}`);
      }
    }
  },
};

// Mounting the routes doesn't use the controllers or the database, so they aren't needed
createApp(fakeApp as unknown as Express, { allowedOrigins: [] } as unknown as Parameters<typeof createApp>[1]);

const documentedRoutes = new Set<string>();
for (const [path, operations] of Object.entries(openApiDocument.paths ?? {})) {
  for (const method of Object.keys(operations ?? {})) {
    documentedRoutes.add(`${method.toUpperCase()} ${path}`);
  }
}

const missing = [...realRoutes].filter((route) => !documentedRoutes.has(route));
const extra = [...documentedRoutes].filter((route) => !realRoutes.has(route));

for (const route of missing) {
  console.error(`Not documented: ${route}`);
}
for (const route of extra) {
  console.error(`Documented but it doesn't exist: ${route}`);
}

if (realRoutes.size === 0 || missing.length > 0 || extra.length > 0) {
  console.error(`Docs check failed (${realRoutes.size} routes found)`);
  process.exitCode = 1;
} else {
  console.log(`Docs match the ${realRoutes.size} routes`);
}
