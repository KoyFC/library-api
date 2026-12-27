import type { Loan, LoanRules } from "#contexts/loans/domain/loan.entity.js";
import type { LoanRepository } from "#contexts/loans/infrastructure/loan.repository.contract.js";

export class LoanService {
  constructor(
    private loanRepository: LoanRepository,
    private rules: LoanRules,
  ) {}

  borrow(userId: string, itemId: string): Promise<Loan> {
    // Stored ids are lowercase, and this one is compared with them
    return this.loanRepository.borrow(userId, itemId.toLowerCase(), this.rules);
  }

  findByUser(userId: string): Promise<Loan[]> {
    return this.loanRepository.findByUser(userId);
  }
}
