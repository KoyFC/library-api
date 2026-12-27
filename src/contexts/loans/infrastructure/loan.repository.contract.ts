import type { Loan, LoanRules } from "#contexts/loans/domain/loan.entity.js";

export interface LoanRepository {
  borrow(userId: string, itemId: string, rules: LoanRules): Promise<Loan>;
}
