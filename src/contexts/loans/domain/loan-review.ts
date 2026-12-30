import type { LoanActionName } from "#contexts/loans/domain/loan-actions.js";

export type Reviewers = {
  disputer_id: string | null; // The admin who said "not received"
  has_other: boolean; // There is an admin who is neither them nor the borrower
};

/**
 * Who can settle a return under review
 *
 * A second opinion, but a case can't stay stuck when there is nobody else
 */
export function canSettle(name: LoanActionName, actorId: string, borrowerId: string, reviewers: Reviewers): boolean {
  // Whoever disagreed can still change their mind
  if (name === "confirm_return" && actorId === reviewers.disputer_id) return true;

  const involved = actorId === borrowerId || actorId === reviewers.disputer_id;
  return !involved || !reviewers.has_other;
}
