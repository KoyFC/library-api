import type { LoanAction } from "#contexts/loans/domain/loan-actions.js";
import type { Loan, LoanFilters, LoanRules, LoanWithUser } from "#contexts/loans/domain/loan.entity.js";

export interface LoanRepository {
  /**
   * Sets one copy aside and creates the reservation, all or nothing
   *
   * @throws {ItemNotFoundError} If the item doesn't exist or is hidden
   * @throws {LoanConflictError} If there are no copies or the loan rules don't allow it
   */
  reserve(userId: string, itemId: string, rules: LoanRules): Promise<Loan>;
  /** Every status, newest first */
  findByUser(userId: string): Promise<Loan[]>;
  /** null if it doesn't exist */
  findById(id: string): Promise<Loan | null>;
  /**
   * Moves the loan to another status, changes the stock and records it, all or nothing
   *
   * @returns null if the loan was not in a status the action starts from
   */
  transition(
    loan: Loan,
    action: LoanAction,
    actorId: string,
    details: { reason?: string | undefined; loanDays: number },
  ): Promise<Loan | null>;
  /**
   * Closes the loan and gives the copy back, all or nothing
   *
   * @returns null if it was not on loan
   */
  markReturned(loan: Loan, actorId: string): Promise<Loan | null>;
  /** Every user's loans, newest first. Overdue ones also count as on loan */
  findAll(filters?: LoanFilters): Promise<LoanWithUser[]>;
}
