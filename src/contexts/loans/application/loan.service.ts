import { LOAN_ACTIONS, type LoanActionName } from "#contexts/loans/domain/loan-actions.js";
import type { Loan, LoanFilters, LoanRules, LoanWithUser } from "#contexts/loans/domain/loan.entity.js";
import type { LoanRepository } from "#contexts/loans/infrastructure/loan.repository.contract.js";
import { LoanActionForbiddenError, LoanActionNotAllowedError, LoanNotFoundError, LoanNotOnLoanError } from "#contexts/loans/domain/loan.errors.js";
import type { PublicUser } from "#contexts/users/domain/user.entity.js";

export class LoanService {
  constructor(
    private loanRepository: LoanRepository,
    private rules: LoanRules,
  ) {}

  reserve(userId: string, itemId: string): Promise<Loan> {
    // Stored ids are lowercase, and this one is compared with them
    return this.loanRepository.reserve(userId, itemId.toLowerCase(), this.rules);
  }

  findByUser(userId: string): Promise<Loan[]> {
    return this.loanRepository.findByUser(userId);
  }

  async runAction(id: string, name: LoanActionName, actor: PublicUser, reason?: string): Promise<Loan> {
    const action = LOAN_ACTIONS[name];
    const loan = await this.loanRepository.findById(id);
    // Someone else's loan looks like it doesn't exist, except to admins
    if (!loan || (loan.user_id !== actor.id && actor.role !== "admin")) {
      throw new LoanNotFoundError();
    }
    if (action.who === "owner" && loan.user_id !== actor.id) {
      throw new LoanNotFoundError();
    }
    if (action.who === "admin" && actor.role !== "admin") {
      throw new LoanActionForbiddenError();
    }

    const changed = await this.loanRepository.transition(loan, action, actor.id, {
      reason,
      loanDays: this.rules.loanDays,
    });
    if (!changed) {
      throw new LoanActionNotAllowedError(action.conflict);
    }
    return changed;
  }

  // "return" is a reserved word, hence the name
  async returnLoan(id: string, actor: PublicUser): Promise<Loan> {
    const loan = await this.loanRepository.findById(id);
    // Someone else's loan looks like it doesn't exist
    if (!loan || (loan.user_id !== actor.id && actor.role !== "admin")) {
      throw new LoanNotFoundError();
    }

    const returned = await this.loanRepository.markReturned(loan, actor.id);
    if (!returned) {
      throw new LoanNotOnLoanError();
    }
    return returned;
  }

  findAll(filters: LoanFilters): Promise<LoanWithUser[]> {
    return this.loanRepository.findAll(filters);
  }
}
