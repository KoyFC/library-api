import type { LoanEventType, LoanStatus } from "#contexts/loans/domain/loan.entity.js";

/** A change of status, with what it does to the stock and the history */
export type LoanAction = {
  who: "owner" | "admin";
  from: LoanStatus[];
  to: LoanStatus;
  event: LoanEventType;
  availableCopies: number; // Added to the item
  needsReason?: boolean;
  conflict: string; // Shown when the status doesn't allow it
};

export const LOAN_ACTION_NAMES = ["cancel", "hand_over", "reject", "report_return", "withdraw_report", "confirm_return"] as const;

export type LoanActionName = (typeof LOAN_ACTION_NAMES)[number];

export const LOAN_ACTIONS: Record<LoanActionName, LoanAction> = {
  cancel: {
    who: "owner",
    from: ["reserved"],
    to: "cancelled",
    event: "cancelled",
    availableCopies: 1,
    conflict: "This reservation is no longer pending",
  },
  hand_over: {
    who: "admin",
    from: ["reserved"],
    to: "on_loan",
    event: "handed_over",
    availableCopies: 0,
    conflict: "This reservation is no longer pending",
  },
  reject: {
    who: "admin",
    from: ["reserved"],
    to: "rejected",
    event: "rejected",
    availableCopies: 1,
    needsReason: true,
    conflict: "This reservation is no longer pending",
  },
  report_return: {
    who: "owner",
    from: ["on_loan"],
    to: "return_reported",
    event: "return_reported",
    availableCopies: 0, // The copy comes back when an admin confirms
    conflict: "This item is not on loan",
  },
  withdraw_report: {
    who: "owner",
    from: ["return_reported"],
    to: "on_loan",
    event: "report_withdrawn",
    availableCopies: 0,
    conflict: "This return is no longer waiting for confirmation",
  },
  // From on_loan too: an admin can record a return nobody reported
  confirm_return: {
    who: "admin",
    from: ["on_loan", "return_reported"],
    to: "returned",
    event: "returned",
    availableCopies: 1,
    conflict: "This item is not on loan",
  },
};
