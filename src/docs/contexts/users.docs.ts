import type { OpenAPIV3_1 } from "openapi-types";
import type { PublicUser } from "#contexts/users/domain/user.entity.js";

// `satisfies` fails the check if a field of PublicUser is missing or extra
const userProperties = {
  id: { type: "string", format: "uuid" },
  email: { type: "string", format: "email" },
  name: { type: "string" },
  role: { type: "string", enum: ["member", "admin"] },
  created_at: { type: "string", format: "date-time" },
} satisfies Record<keyof PublicUser, OpenAPIV3_1.SchemaObject>;

export const userSchema: OpenAPIV3_1.SchemaObject = {
  type: "object",
  required: Object.keys(userProperties),
  properties: userProperties,
};
