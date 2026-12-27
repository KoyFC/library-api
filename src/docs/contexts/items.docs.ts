import type { OpenAPIV3_1 } from "openapi-types";
import type { Item, ItemFilters, NewItem } from "#contexts/items/domain/item.entity.js";
import { type DocsPaths, errorResponse, idParameter, jsonContent } from "#docs/contexts/shared.docs.js";

const itemProperties = {
  id: { type: "string", format: "uuid" },
  type: { type: "string", enum: ["book", "game"] },
  title: { type: "string" },
  creator: { type: "string" },
  description: { type: ["string", "null"] },
  total_copies: { type: "integer", minimum: 0 },
  available_copies: { type: "integer", minimum: 0, description: "total_copies minus the copies on loan" },
  created_at: { type: "string", format: "date-time" },
  hidden_at: { type: ["string", "null"], format: "date-time", description: "null while the item is visible" },
} satisfies Record<keyof Item, OpenAPIV3_1.SchemaObject>;

export const itemSchema: OpenAPIV3_1.SchemaObject = {
  type: "object",
  required: Object.keys(itemProperties),
  properties: itemProperties,
};

const newItemProperties = {
  type: itemProperties.type,
  title: itemProperties.title,
  creator: itemProperties.creator,
  description: itemProperties.description,
  total_copies: itemProperties.total_copies,
} satisfies Record<keyof NewItem, OpenAPIV3_1.SchemaObject>;

// Used by create and replace
const itemBody: OpenAPIV3_1.RequestBodyObject = {
  required: true,
  content: jsonContent(
    { type: "object", required: ["type", "title", "creator", "total_copies"], properties: newItemProperties },
    { type: "book", title: "Dune", creator: "Frank Herbert", description: "Science fiction novel set on a desert planet", total_copies: 3 },
  ),
};

const filterParameters = {
  search: {
    name: "search",
    in: "query",
    description: "Text in the title or the creator, ignoring case",
    schema: { type: "string" },
  },
  type: { name: "type", in: "query", schema: itemProperties.type },
  available: {
    name: "available",
    in: "query",
    description: "true to show only items with copies left",
    schema: { type: "boolean" },
  },
  hidden: {
    name: "hidden",
    in: "query",
    description: "true for only hidden items, false for only visible ones. Ignored for members",
    schema: { type: "boolean" },
  },
} satisfies Record<keyof ItemFilters, OpenAPIV3_1.ParameterObject>;

const itemContent = jsonContent({ $ref: "#/components/schemas/Item" });

const unauthorized = errorResponse("Missing, invalid or expired token");
const adminsOnly = errorResponse("Only admins can do this");
const notFound = errorResponse("Item not found");
const invalidId = errorResponse("id must be a valid uuid");

export const itemPaths: DocsPaths = {
  "/items": {
    get: {
      tags: ["Items"],
      summary: "List the catalog",
      parameters: Object.values(filterParameters),
      responses: {
        200: {
          description: "Items ordered by title",
          content: jsonContent({ type: "array", items: { $ref: "#/components/schemas/Item" } }),
        },
        400: errorResponse("Invalid filter"),
        401: unauthorized,
      },
    },
    post: {
      tags: ["Items"],
      summary: "Create an item (admin)",
      requestBody: itemBody,
      responses: {
        201: { description: "Item created", content: itemContent },
        400: errorResponse("Invalid data"),
        401: unauthorized,
        403: adminsOnly,
      },
    },
  },
  "/items/{id}": {
    get: {
      tags: ["Items"],
      summary: "Get one item",
      parameters: [idParameter],
      responses: {
        200: { description: "The item", content: itemContent },
        400: invalidId,
        401: unauthorized,
        404: errorResponse("Item not found, or hidden and you are a member"),
      },
    },
    put: {
      tags: ["Items"],
      summary: "Replace an item (admin)",
      parameters: [idParameter],
      requestBody: itemBody,
      responses: {
        200: { description: "Item replaced", content: itemContent },
        400: errorResponse("Invalid data"),
        401: unauthorized,
        403: adminsOnly,
        404: notFound,
        409: errorResponse("total_copies is lower than the copies on loan"),
      },
    },
    delete: {
      tags: ["Items"],
      summary: "Hide an item (admin)",
      description: "Members can't see or borrow it. Admins can restore it",
      parameters: [idParameter],
      responses: {
        204: { description: "Item hidden" },
        400: invalidId,
        401: unauthorized,
        403: adminsOnly,
        404: notFound,
      },
    },
  },
  "/items/{id}/restore": {
    post: {
      tags: ["Items"],
      summary: "Show a hidden item again (admin)",
      parameters: [idParameter],
      responses: {
        200: { description: "Item visible", content: itemContent },
        400: invalidId,
        401: unauthorized,
        403: adminsOnly,
        404: notFound,
      },
    },
  },
  "/items/{id}/permanent": {
    delete: {
      tags: ["Items"],
      summary: "Delete a hidden item for good (admin)",
      description: "It can't be undone. Loans keep the title and get item_id null",
      parameters: [
        idParameter,
        {
          name: "force",
          in: "query",
          description: "true to delete it even with copies on loan",
          schema: { type: "boolean" },
        },
      ],
      responses: {
        204: { description: "Item deleted" },
        400: errorResponse("Invalid id or force"),
        401: unauthorized,
        403: adminsOnly,
        404: notFound,
        409: errorResponse("The item is not hidden, or has copies on loan"),
      },
    },
  },
};
