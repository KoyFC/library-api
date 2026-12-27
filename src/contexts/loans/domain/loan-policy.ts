import type { Loan } from "#contexts/loans/domain/loan.entity.js";
import {
  ItemAlreadyBorrowedError,
  LoanLimitError,
  OverdueLoansError,
} from "#contexts/loans/domain/loan.errors.js";

export function assertCanBorrow(activeLoans: Loan[], itemId: string, maxActiveLoans: number): void {
  if (activeLoans.some((loan) => loan.item_id === itemId)) {
    throw new ItemAlreadyBorrowedError();
  }
  if (activeLoans.some((loan) => loan.overdue)) {
    throw new OverdueLoansError();
  }
  if (activeLoans.length >= maxActiveLoans) {
    throw new LoanLimitError(maxActiveLoans);
  }
}
