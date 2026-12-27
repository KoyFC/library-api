import type { Loan, LoanRules } from "#contexts/loans/domain/loan.entity.js";

export interface LoanRepository {
  /**
   * Takes one copy and creates the loan, all or nothing
   *
   * @throws {ItemNotFoundError} If the item doesn't exist or is hidden
   * @throws {LoanConflictError} If there are no copies or the loan rules don't allow it
   */
  borrow(userId: string, itemId: string, rules: LoanRules): Promise<Loan>;
  /** Active and returned loans, newest first */
  findByUser(userId: string): Promise<Loan[]>;
}
