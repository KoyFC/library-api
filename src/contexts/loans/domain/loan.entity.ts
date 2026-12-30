export type Loan = {
  id: string;
  user_id: string;
  item_id: string | null; // null when the item was permanently deleted
  item_title: string;
  status: LoanStatus;
  status_since: Date;
  borrowed_at: Date | null; // null until an admin hands the item over
  due_at: Date | null;
  returned_at: Date | null;
  overdue: boolean; // Calculated by the query, not stored
  expires_at: Date | null; // Only while reserved
  reason: string | null; // Why it was last changed, from loan_events
  pickup_pending: boolean; // The borrower can still say if they got it
  needs_review: boolean; // Disagreement, or a report nobody answered
};

export type LoanRules = {
  loanDays: number;
  maxActiveLoans: number;
};

// The stored ones. Overdue is worked out on each read
export const LOAN_STATUSES = [
  "reserved",
  "on_loan",
  "pickup_disputed",
  "return_reported",
  "return_disputed",
  "returned",
  "rejected",
  "cancelled",
  "expired",
  "voided",
  "lost",
] as const;

export type LoanStatus = (typeof LOAN_STATUSES)[number];

// Not finished yet: they take a place in the limit and one per item
export const OPEN_STATUSES: LoanStatus[] = [
  "reserved",
  "on_loan",
  "pickup_disputed",
  "return_reported",
  "return_disputed",
];

export type LoanStatusFilter = LoanStatus | "overdue";

export type LoanEventType =
  | "reserved"
  | "handed_over"
  | "cancelled"
  | "expired"
  | "rejected"
  | "pickup_confirmed"
  | "pickup_disputed"
  | "pickup_kept"
  | "voided"
  | "return_reported"
  | "report_withdrawn"
  | "not_received"
  | "not_returned"
  | "returned"
  | "lost"
  | "found";

export type LoanFilters = {
  user_id?: string;
  status?: LoanStatusFilter;
};

// For admins, who need to know who to ask for the item
export type LoanWithUser = Loan & { user_name: string; user_email: string };
