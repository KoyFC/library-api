import type { Loan, LoanFilters, LoanRules, LoanWithUser } from "#contexts/loans/domain/loan.entity.js";
import type { LoanRepository } from "#contexts/loans/infrastructure/loan.repository.contract.js";
import { LoanActionNotAllowedError, LoanNotFoundError, LoanNotOnLoanError } from "#contexts/loans/domain/loan.errors.js";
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
