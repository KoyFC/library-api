import type { HandOverAction } from "#contexts/loans/domain/hand-over-action.js";
import { LOAN_ACTIONS, type LoanActionName } from "#contexts/loans/domain/loan-actions.js";
import { canSettle } from "#contexts/loans/domain/loan-review.js";
import type { Loan, LoanFilters, LoanRules, LoanWithUser } from "#contexts/loans/domain/loan.entity.js";
import type { LoanRepository } from "#contexts/loans/infrastructure/loan.repository.contract.js";
import { LoanActionForbiddenError, LoanActionNotAllowedError, LoanNotFoundError } from "#contexts/loans/domain/loan.errors.js";
import type { PublicUser } from "#contexts/users/domain/user.entity.js";

// Closing a case under review, in any way, needs the second opinion
const REVIEW_DECISIONS: LoanActionName[] = ["confirm_return", "not_returned", "mark_lost"];

export class LoanService {
  constructor(
    private loanRepository: LoanRepository,
    private rules: LoanRules,
    private handOverActions: HandOverAction[] = [],
  ) {}

  reserve(userId: string, itemId: string): Promise<Loan> {
    // Stored ids are lowercase, and this one is compared with them
    return this.loanRepository.reserve(userId, itemId.toLowerCase(), this.rules);
  }

  expireReservations(): Promise<void> {
    return this.loanRepository.expireReservations();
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

    if (loan.needs_review && REVIEW_DECISIONS.includes(name)) {
      const reviewers = await this.loanRepository.findReviewers(loan);
      if (!canSettle(name, actor.id, loan.user_id, reviewers)) {
        throw new LoanActionForbiddenError("Another admin has to review this");
      }
    }

    const changed = await this.loanRepository.transition(loan, action, actor.id, {
      reason,
      loanDays: this.rules.loanDays,
    });
    if (!changed) {
      throw new LoanActionNotAllowedError(action.conflict);
    }
    if (action.event === "handed_over") {
      await this.runHandOverActions(changed);
    }
    return changed;
  }

  findAll(filters: LoanFilters): Promise<LoanWithUser[]> {
    return this.loanRepository.findAll(filters);
  }

  // The hand-over is already saved, so a failure here only gets logged
  private async runHandOverActions(loan: Loan): Promise<void> {
    for (const handOverAction of this.handOverActions) {
      try {
        await handOverAction(loan);
      } catch (error) {
        console.error(`Hand over action failed for loan ${loan.id}`, error);
      }
    }
  }
}
