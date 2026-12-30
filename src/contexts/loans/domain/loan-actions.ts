import type { LoanEventType, LoanStatus } from "#contexts/loans/domain/loan.entity.js";

/** A change of status, with what it does to the stock and the history */
export type LoanAction = {
  who: "owner" | "admin";
  from: LoanStatus[];
  to: LoanStatus;
  event: LoanEventType;
  availableCopies: number; // Added to the item
  startsLoan?: boolean; // Sets borrowed_at and due_at
  needsReason?: boolean;
  conflict: string; // Shown when the status doesn't allow it
};

export const LOAN_ACTION_NAMES = ["cancel"] as const;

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
};
