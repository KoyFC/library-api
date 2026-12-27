import type { Loan } from "#contexts/loans/domain/loan.entity.js";
import {
  ItemAlreadyBorrowedError,
  LoanLimitError,
  OverdueLoansError,
} from "#contexts/loans/domain/loan.errors.js";

/**
 * Checks the rules that depend on what the user already has on loan, not the stock
 *
 * @param activeLoans - The user's loans that haven't been returned
 * @throws {ItemAlreadyBorrowedError}
 * @throws {OverdueLoansError}
 * @throws {LoanLimitError}
 */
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
