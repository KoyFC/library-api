import type { OpenAPIV3_1 } from "openapi-types";
import type { CreateUserInput, UpdateUserInput } from "#contexts/users/application/user.service.js";
import type { PublicUser, UserPage, UserQuery } from "#contexts/users/domain/user.entity.js";
import {
  type DocsPaths,
  adminsOnly,
  errorResponse,
  idParameter,
  invalidId,
  jsonContent,
  unauthorized
} from "#docs/contexts/shared.docs.js";

// `satisfies` fails the check if a field of PublicUser is missing or extra
const userProperties = {
  id: { type: "string", format: "uuid" },
  email: { type: "string", format: "email" },
  name: { type: "string" },
  role: { type: "string", enum: ["member", "admin"] },
  created_at: { type: "string", format: "date-time" }
} satisfies Record<keyof PublicUser, OpenAPIV3_1.SchemaObject>;

export const userSchema: OpenAPIV3_1.SchemaObject = {
  type: "object",
  required: Object.keys(userProperties),
  properties: userProperties
};

const userPageProperties = {
  users: { type: "array", items: { $ref: "#/components/schemas/User" } },
  total: { type: "integer", minimum: 0, description: "Every user that matches the filters, not only this page" }
} satisfies Record<keyof UserPage, OpenAPIV3_1.SchemaObject | OpenAPIV3_1.ReferenceObject>;

export const userPageSchema: OpenAPIV3_1.SchemaObject = {
  type: "object",
  required: Object.keys(userPageProperties),
  properties: userPageProperties
};

const queryParameters = {
  search: {
    name: "search",
    in: "query",
    description: "Text in the name or the email, ignoring case",
    schema: { type: "string" }
  },
  role: { name: "role", in: "query", schema: userProperties.role },
  limit: {
    name: "limit",
    in: "query",
    description: "Users per page",
    schema: { type: "integer", minimum: 1, maximum: 100, default: 12 }
  },
  offset: {
    name: "offset",
    in: "query",
    description: "Users to skip",
    schema: { type: "integer", minimum: 0, maximum: 1000000, default: 0 }
  }
} satisfies Record<keyof UserQuery, OpenAPIV3_1.ParameterObject>;

// What a client sends, also used by register and login
export const userInputProperties = {
  email: userProperties.email,
  password: { type: "string", minLength: 8, maxLength: 128 },
  name: { type: "string", maxLength: 100 }
} satisfies Record<Exclude<keyof CreateUserInput, "role">, OpenAPIV3_1.SchemaObject>;

const createProperties = {
  ...userInputProperties,
  role: { ...userProperties.role, default: "member" }
} satisfies Record<keyof CreateUserInput, OpenAPIV3_1.SchemaObject>;

// Field by field: the password can't be changed here
const updateProperties = {
  email: userInputProperties.email,
  name: userInputProperties.name,
  role: userProperties.role
} satisfies Record<keyof UpdateUserInput, OpenAPIV3_1.SchemaObject>;

const userContent = jsonContent({ $ref: "#/components/schemas/User" });
const notFound = errorResponse("User not found");
const emailTaken = errorResponse("Email is already registered");

export const userPaths: DocsPaths = {
  "/users/me": {
    get: {
      tags: ["Users"],
      summary: "Get your own user",
      responses: {
        200: { description: "Your user", content: userContent },
        401: unauthorized
      }
    }
  },
  "/users/me/password": {
    post: {
      tags: ["Users"],
      summary: "Change your own password",
      description: "Ends your other sessions. The one of the refresh token stays open",
      requestBody: {
        required: true,
        content: jsonContent(
          {
            type: "object",
            required: ["current_password", "new_password", "refresh_token"],
            properties: {
              current_password: { type: "string" },
              new_password: userInputProperties.password,
              refresh_token: { type: "string" }
            }
          },
          {
            current_password: "your-current-password",
            new_password: "at-least-8-characters",
            refresh_token: "the-one-you-got-at-login"
          }
        )
      },
      responses: {
        204: { description: "Password changed" },
        400: errorResponse("Invalid data or wrong current password"),
        401: unauthorized
      }
    }
  },
  "/users": {
    get: {
      tags: ["Users"],
      summary: "List the users (admin)",
      parameters: Object.values(queryParameters),
      responses: {
        200: {
          description: "One page of users, ordered by name",
          content: jsonContent({ $ref: "#/components/schemas/UserPage" })
        },
        400: errorResponse("Invalid parameter"),
        401: unauthorized,
        403: adminsOnly
      }
    },
    post: {
      tags: ["Users"],
      summary: "Create a member or an admin (admin)",
      requestBody: {
        required: true,
        content: jsonContent(
          { type: "object", required: ["email", "password", "name"], properties: createProperties },
          { email: "ana@example.com", password: "at-least-8-characters", name: "Ana", role: "member" }
        )
      },
      responses: {
        201: { description: "User created", content: userContent },
        400: errorResponse("Invalid data"),
        401: unauthorized,
        403: adminsOnly,
        409: emailTaken
      }
    }
  },
  "/users/{id}": {
    get: {
      tags: ["Users"],
      summary: "Get one user (admin)",
      parameters: [idParameter],
      responses: {
        200: { description: "The user", content: userContent },
        400: invalidId,
        401: unauthorized,
        403: adminsOnly,
        404: notFound
      }
    },
    patch: {
      tags: ["Users"],
      summary: "Update the fields you send (admin)",
      parameters: [idParameter],
      requestBody: {
        required: true,
        // Only the name in the example, so Execute doesn't change a role by accident
        content: jsonContent({ type: "object", minProperties: 1, properties: updateProperties }, { name: "Ana" })
      },
      responses: {
        200: { description: "User updated", content: userContent },
        400: errorResponse("Invalid data or nothing to update"),
        401: unauthorized,
        403: errorResponse("Only admins can do this, and you can't change your own role"),
        404: notFound,
        409: emailTaken
      }
    }
  }
};
