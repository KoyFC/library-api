// Swagger UI comes from a CDN, so Vercel doesn't have to serve files from node_modules
// The integrity hashes belong to this exact version, so change them together
const CDN = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0";

export const swaggerPage = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Library API docs</title>
    <link
      rel="stylesheet"
      href="${CDN}/swagger-ui.css"
      integrity="sha256-frn1oSXkvJs/C3GGm2bRo9fFAfly9T1E75HCrmxb2l4="
      crossorigin="anonymous"
    />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script
      src="${CDN}/swagger-ui-bundle.js"
      integrity="sha256-sWTFoiU15A2uCMACcWdKZ+Q37BlQmMVfzt+P+sesPIg="
      crossorigin="anonymous"
    ></script>
    <script>
      SwaggerUIBundle({
        url: "/docs/openapi.json",
        dom_id: "#swagger-ui",
        // The token is gone after reloading the page
        persistAuthorization: false,
        // Don't send the document to the online validator
        validatorUrl: null,
      });
    </script>
  </body>
</html>`;
