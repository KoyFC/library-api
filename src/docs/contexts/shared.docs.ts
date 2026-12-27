import type { OpenAPIV3_1 } from "openapi-types";

type Method = "get" | "post" | "put" | "patch" | "delete";

// OpenAPIV3_1.PathsObject mixes 3.0 and 3.1 types, which fails with exactOptionalPropertyTypes
export type DocsPaths = Record<string, Partial<Record<Method, OpenAPIV3_1.OperationObject>>>;

// Every error of the API has this shape
export const errorSchema: OpenAPIV3_1.SchemaObject = {
  type: "object",
  required: ["message"],
  properties: {
    message: { type: "string" },
  },
};

// Creates the button "Authorize" in Swagger UI
export const bearerAuth: OpenAPIV3_1.SecuritySchemeObject = {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
};

// Swagger UI fills the request body with the example
export function jsonContent(schema: OpenAPIV3_1.SchemaObject | OpenAPIV3_1.ReferenceObject, example?: object) {
  return { "application/json": { schema, ...(example && { example }) } };
}

export const unauthorized = errorResponse("Missing, invalid or expired token");
export const adminsOnly = errorResponse("Only admins can do this");
export const invalidId = errorResponse("id must be a valid uuid");

// The {id} of routes like /items/{id}
export const idParameter: OpenAPIV3_1.ParameterObject = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};

export function errorResponse(description: string): OpenAPIV3_1.ResponseObject {
  return { description, content: jsonContent({ $ref: "#/components/schemas/Error" }) };
}
