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
