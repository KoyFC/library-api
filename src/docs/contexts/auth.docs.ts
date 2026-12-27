import type { OpenAPIV3_1 } from "openapi-types";
import type { LoginResult, RegisterInput } from "#contexts/auth/application/auth.service.js";
import type { SessionTokens } from "#contexts/auth/application/session.service.js";
import { type DocsPaths, errorResponse, jsonContent } from "#docs/contexts/shared.docs.js";

const registerProperties = {
  email: { type: "string", format: "email" },
  password: { type: "string", minLength: 8, maxLength: 128 },
  name: { type: "string", maxLength: 100 },
} satisfies Record<keyof RegisterInput, OpenAPIV3_1.SchemaObject>;

const tokenProperties = {
  token: { type: "string", description: "Access token, to paste in Authorize" },
  refresh_token: { type: "string", description: "Works only once" },
} satisfies Record<keyof SessionTokens, OpenAPIV3_1.SchemaObject>;

const loginProperties = {
  ...tokenProperties,
  user: { $ref: "#/components/schemas/User" },
} satisfies Record<keyof LoginResult, OpenAPIV3_1.SchemaObject | OpenAPIV3_1.ReferenceObject>;

// Used by refresh and logout
const refreshTokenBody: OpenAPIV3_1.RequestBodyObject = {
  required: true,
  content: jsonContent({
    type: "object",
    required: ["refresh_token"],
    properties: { refresh_token: { type: "string" } },
  }),
};

export const authPaths: DocsPaths = {
  "/auth/register": {
    post: {
      tags: ["Auth"],
      summary: "Create a member account",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { type: "object", required: Object.keys(registerProperties), properties: registerProperties },
            example: { email: "ana@example.com", password: "at-least-8-characters", name: "Ana" },
          },
        },
      },
      responses: {
        201: { description: "Account created", content: jsonContent({ $ref: "#/components/schemas/User" }) },
        400: errorResponse("Invalid data"),
        409: errorResponse("Email is already registered"),
      },
    },
  },
  "/auth/login": {
    post: {
      tags: ["Auth"],
      summary: "Log in and get the tokens",
      security: [],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["email", "password"],
              properties: { email: registerProperties.email, password: { type: "string" } },
            },
            example: { email: "ana@example.com", password: "at-least-8-characters" },
          },
        },
      },
      responses: {
        200: {
          description: "Logged in",
          content: jsonContent({ type: "object", required: Object.keys(loginProperties), properties: loginProperties }),
        },
        400: errorResponse("Invalid data"),
        401: errorResponse("Invalid email or password"),
      },
    },
  },
  "/auth/refresh": {
    post: {
      tags: ["Auth"],
      summary: "Exchange a refresh token for new tokens",
      security: [],
      requestBody: refreshTokenBody,
      responses: {
        200: {
          description: "New tokens, save both",
          content: jsonContent({ type: "object", required: Object.keys(tokenProperties), properties: tokenProperties }),
        },
        400: errorResponse("Invalid data"),
        401: errorResponse("Invalid or expired refresh token"),
      },
    },
  },
  "/auth/logout": {
    post: {
      tags: ["Auth"],
      summary: "End the session",
      security: [],
      requestBody: refreshTokenBody,
      responses: {
        204: { description: "Done, even if the token was not valid" },
        400: errorResponse("Invalid data"),
      },
    },
  },
};
