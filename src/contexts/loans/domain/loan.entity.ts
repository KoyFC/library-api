export type Loan = {
  id: string;
  user_id: string;
  item_id: string | null; // null when the item was permanently deleted
  item_title: string;
  borrowed_at: Date;
  due_at: Date;
  returned_at: Date | null;
  overdue: boolean; // Calculated by the query, not stored
};

export type LoanRules = {
  loanDays: number;
  maxActiveLoans: number;
};

export type LoanStatus = "active" | "overdue" | "returned";

export type LoanFilters = {
  user_id?: string;
  status?: LoanStatus;
};

// For admins, who need to know who to ask for the item
export type LoanWithUser = Loan & { user_name: string; user_email: string };
