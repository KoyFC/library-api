import type { Loan } from "#contexts/loans/domain/loan.entity.js";

/** Something to do once an item has been handed over, like sending a download link */
export type HandOverAction = (loan: Loan) => Promise<void>;
