import type { OpenAPIV3_1 } from "openapi-types";
import { LOAN_ACTION_NAMES } from "#contexts/loans/domain/loan-actions.js";
import { LOAN_STATUSES } from "#contexts/loans/domain/loan.entity.js";
import type { Loan, LoanFilters, LoanWithUser } from "#contexts/loans/domain/loan.entity.js";
import {
  type DocsPaths,
  adminsOnly,
  errorResponse,
  idParameter,
  invalidId,
  jsonContent,
  unauthorized,
} from "#docs/contexts/shared.docs.js";

const loanProperties = {
  id: { type: "string", format: "uuid" },
  user_id: { type: "string", format: "uuid" },
  item_id: { type: ["string", "null"], format: "uuid", description: "null if the item was permanently deleted" },
  item_title: { type: "string" },
  status: { type: "string", enum: [...LOAN_STATUSES] },
  status_since: { type: "string", format: "date-time" },
  borrowed_at: { type: ["string", "null"], format: "date-time", description: "null until it is handed over" },
  due_at: { type: ["string", "null"], format: "date-time", description: "null until it is handed over" },
  reason: { type: ["string", "null"], description: "Why it was rejected" },
  returned_at: { type: ["string", "null"], format: "date-time", description: "null unless it is returned" },
  overdue: { type: "boolean" },
} satisfies Record<keyof Loan, OpenAPIV3_1.SchemaObject>;

export const loanSchema: OpenAPIV3_1.SchemaObject = {
  type: "object",
  required: Object.keys(loanProperties),
  properties: loanProperties,
};

// Only the fields that LoanWithUser adds to Loan
const userOfLoanProperties = {
  user_name: { type: "string" },
  user_email: { type: "string", format: "email" },
} satisfies Record<Exclude<keyof LoanWithUser, keyof Loan>, OpenAPIV3_1.SchemaObject>;

// allOf means "a Loan and also these fields"
export const loanWithUserSchema: OpenAPIV3_1.SchemaObject = {
  allOf: [
    { $ref: "#/components/schemas/Loan" },
    { type: "object", required: Object.keys(userOfLoanProperties), properties: userOfLoanProperties },
  ],
};

const filterParameters = {
  user_id: {
    name: "user_id",
    in: "query",
    description: "Only the loans of this user",
    schema: { type: "string", format: "uuid" },
  },
  status: {
    name: "status",
    in: "query",
    description: "on_loan includes the overdue ones",
    schema: { type: "string", enum: ["overdue", ...LOAN_STATUSES] },
  },
} satisfies Record<keyof LoanFilters, OpenAPIV3_1.ParameterObject>;

const loanContent = jsonContent({ $ref: "#/components/schemas/Loan" });

export const loanPaths: DocsPaths = {
  "/loans": {
    get: {
      tags: ["Loans"],
      summary: "List every loan (admin)",
      parameters: Object.values(filterParameters),
      responses: {
        200: {
          description: "Loans, newest first",
          content: jsonContent({ type: "array", items: { $ref: "#/components/schemas/LoanWithUser" } }),
        },
        400: errorResponse("Invalid filter"),
        401: unauthorized,
        403: adminsOnly,
      },
    },
    post: {
      tags: ["Loans"],
      summary: "Reserve an item",
      description: "Sets one copy aside for the logged-in user until an admin hands it over",
      requestBody: {
        required: true,
        content: jsonContent({
          type: "object",
          required: ["item_id"],
          properties: { item_id: { type: "string", format: "uuid" } },
        }),
      },
      responses: {
        201: { description: "Item reserved", content: loanContent },
        400: errorResponse("item_id is missing or not a uuid"),
        401: unauthorized,
        404: errorResponse("The item doesn't exist or is hidden"),
        409: errorResponse(
          "No copies left, you already have it, you have an overdue loan or you reached the loan limit",
        ),
      },
    },
  },
  "/loans/me": {
    get: {
      tags: ["Loans"],
      summary: "List your loans",
      responses: {
        200: {
          description: "Your loans, newest first",
          content: jsonContent({ type: "array", items: { $ref: "#/components/schemas/Loan" } }),
        },
        401: unauthorized,
      },
    },
  },
  "/loans/{id}/actions": {
    post: {
      tags: ["Loans"],
      summary: "Do something with a loan",
      description: "cancel: the person who reserved gives the copy back. " +
        "hand_over (admins): the loan starts now. reject (admins): needs a reason. Those three only while reserved. " +
        "report_return: the borrower says it is back. withdraw_report: takes that back. " +
        "confirm_return (admins): the copy comes back, with or without a report",
      parameters: [idParameter],
      requestBody: {
        required: true,
        content: jsonContent({
          type: "object",
          required: ["action"],
          properties: {
            action: { type: "string", enum: [...LOAN_ACTION_NAMES] },
            reason: { type: "string", maxLength: 500, description: "Only for reject" },
          },
        }),
      },
      responses: {
        200: { description: "The loan after the action", content: loanContent },
        400: errorResponse("Unknown action or id, or missing reason"),
        401: unauthorized,
        403: errorResponse("Only admins can do this"),
        404: errorResponse("Loan not found, or it is someone else's"),
        409: errorResponse("The status of the loan doesn't allow it"),
      },
    },
  },
  "/loans/{id}/return": {
    post: {
      tags: ["Loans"],
      summary: "Return a loan",
      description: "Members return their own loans, admins can return anyone's",
      parameters: [idParameter],
      responses: {
        200: { description: "Loan returned", content: loanContent },
        400: invalidId,
        401: unauthorized,
        404: errorResponse("Loan not found, or it is someone else's and you are a member"),
        409: errorResponse("This item is not on loan"),
      },
    },
  },
};
