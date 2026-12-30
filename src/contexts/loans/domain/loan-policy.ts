import type { Loan } from "#contexts/loans/domain/loan.entity.js";
import {
  ItemAlreadyBorrowedError,
  ItemAlreadyReservedError,
  LoanLimitError,
  OverdueLoansError,
} from "#contexts/loans/domain/loan.errors.js";

/**
 * Checks the rules that depend on what the user already has, not the stock
 *
 * @param currentLoans - The user's reservations and loans that are still open
 * @throws {ItemAlreadyBorrowedError}
 * @throws {ItemAlreadyReservedError}
 * @throws {OverdueLoansError}
 * @throws {LoanLimitError}
 */
export function assertCanBorrow(currentLoans: Loan[], itemId: string, maxActiveLoans: number): void {
  const sameItem = currentLoans.find((loan) => loan.item_id === itemId);
  if (sameItem) {
    throw sameItem.status === "reserved" ? new ItemAlreadyReservedError() : new ItemAlreadyBorrowedError();
  }
  if (currentLoans.some((loan) => loan.overdue)) {
    throw new OverdueLoansError();
  }
  // Reservations will become loans, so they already take a place
  if (currentLoans.length >= maxActiveLoans) {
    throw new LoanLimitError(maxActiveLoans);
  }
}
