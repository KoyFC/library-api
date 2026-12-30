import type { Loan } from "#contexts/loans/domain/loan.entity.js";
import {
  ItemAlreadyBorrowedError,
  ItemAlreadyReservedError,
  LoanLimitError,
  OverdueLoansError,
  ReservationWaitError,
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

// Minutes to wait after the 1st, 2nd and 3rd reservation that came to nothing. The last one is the cap
const WAIT_MINUTES = [15, 60, 6 * 60, 24 * 60] as const;

/**
 * Stops someone from holding an item forever by reserving it again and again
 *
 * @param closedAt - When the user's cancelled or expired reservations of this item closed, last 30 days only
 * @throws {ReservationWaitError}
 */
export function assertNoReservationWait(closedAt: Date[], now: Date): void {
  if (closedAt.length === 0) {
    return;
  }
  const minutes = WAIT_MINUTES[Math.min(closedAt.length, WAIT_MINUTES.length) - 1] as number;
  const waitEnd = Math.max(...closedAt.map((date) => date.getTime())) + minutes * 60_000;
  if (waitEnd > now.getTime()) {
    throw new ReservationWaitError(Math.ceil((waitEnd - now.getTime()) / 60_000));
  }
}
