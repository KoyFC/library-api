import type { LoanEventType, LoanStatus } from "#contexts/loans/domain/loan.entity.js";

/** A change of status, with what it does to the stock and the history */
export type LoanAction = {
  who: "owner" | "admin";
  from: LoanStatus[];
  to: LoanStatus;
  event: LoanEventType;
  availableCopies: number; // Added to the item
  totalCopies?: number; // Added to the item
  onlyWhilePickupPending?: boolean;
  needsReason?: boolean;
  conflict: string; // Shown when the status doesn't allow it
};

export const LOAN_ACTION_NAMES = [
  "cancel",
  "hand_over",
  "reject",
  "confirm_pickup",
  "dispute_pickup",
  "keep_loan",
  "void_loan",
  "report_return",
  "withdraw_report",
  "confirm_return",
  "not_received",
  "not_returned",
  "mark_lost",
  "mark_found",
] as const;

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
  confirm_pickup: {
    who: "owner",
    from: ["on_loan"],
    to: "on_loan",
    event: "pickup_confirmed",
    availableCopies: 0,
    onlyWhilePickupPending: true,
    conflict: "You can no longer answer this",
  },
  dispute_pickup: {
    who: "owner",
    from: ["on_loan"],
    to: "pickup_disputed",
    event: "pickup_disputed",
    availableCopies: 0,
    onlyWhilePickupPending: true,
    conflict: "You can no longer answer this",
  },
  keep_loan: {
    who: "admin",
    from: ["pickup_disputed"],
    to: "on_loan",
    event: "pickup_kept",
    availableCopies: 0,
    needsReason: true,
    conflict: "There is no pickup dispute",
  },
  void_loan: {
    who: "admin",
    from: ["pickup_disputed"],
    to: "voided",
    event: "voided",
    availableCopies: 1,
    conflict: "There is no pickup dispute",
  },
  report_return: {
    who: "owner",
    from: ["on_loan"],
    to: "return_reported",
    event: "return_reported",
    availableCopies: 0,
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
    from: ["on_loan", "return_reported", "return_disputed"],
    to: "returned",
    event: "returned",
    availableCopies: 1,
    conflict: "This item is not on loan",
  },
  not_received: {
    who: "admin",
    from: ["return_reported"],
    to: "return_disputed",
    event: "not_received",
    availableCopies: 0,
    needsReason: true,
    conflict: "There is no return to answer",
  },
  not_returned: {
    who: "admin",
    from: ["return_disputed"],
    to: "on_loan",
    event: "not_returned",
    availableCopies: 0,
    needsReason: true,
    conflict: "There is no disagreement",
  },
  mark_lost: {
    who: "admin",
    from: ["on_loan", "pickup_disputed", "return_reported", "return_disputed"],
    to: "lost",
    event: "lost",
    availableCopies: 0,
    totalCopies: -1,
    needsReason: true,
    conflict: "This item is not on loan",
  },
  mark_found: {
    who: "admin",
    from: ["lost"],
    to: "returned",
    event: "found",
    availableCopies: 1,
    totalCopies: 1,
    conflict: "This item is not lost",
  },
};
