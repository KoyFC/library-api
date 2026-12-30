import type { IDatabase, ITask } from "pg-promise";
import type { Item } from "#contexts/items/domain/item.entity.js";
import { ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import { OPEN_STATUSES } from "#contexts/loans/domain/loan.entity.js";
import type { Loan, LoanEventType, LoanFilters, LoanRules, LoanWithUser } from "#contexts/loans/domain/loan.entity.js";
import type { LoanAction } from "#contexts/loans/domain/loan-actions.js";
import type { Reviewers } from "#contexts/loans/domain/loan-review.js";
import { NoCopiesLeftError } from "#contexts/loans/domain/loan.errors.js";
import { assertCanBorrow, assertNoReservationWait } from "#contexts/loans/domain/loan-policy.js";
import type { LoanRepository } from "#contexts/loans/infrastructure/loan.repository.contract.js";

// Overdue is worked out on each read, so nothing has to update it when the date passes
const RESERVATION_DAYS = 1;
const PICKUP_DAYS = 3; // To say "I didn't get it"
const REVIEW_DAYS = 3; // A report nobody answered goes to review

// While a return is reported or a pickup disputed, lateness stops at that date
const OVERDUE = `loans.status IN ('on_loan', 'pickup_disputed', 'return_reported', 'return_disputed')
  AND loans.due_at <= COALESCE(loans.frozen_at, now())`;
// Loans from before the hand-over existed have no such event. Reporting a return means you got it
const PICKUP_PENDING = `loans.status = 'on_loan'
  AND EXISTS (SELECT 1 FROM loan_events WHERE loan_id = loans.id AND type = 'handed_over'
    AND created_at > now() - interval '${PICKUP_DAYS} days')
  AND NOT EXISTS (SELECT 1 FROM loan_events WHERE loan_id = loans.id
    AND type IN ('pickup_confirmed', 'pickup_disputed', 'return_reported'))`;
const NEEDS_REVIEW = `loans.status = 'return_disputed'
  OR (loans.status = 'return_reported' AND loans.status_since <= now() - interval '${REVIEW_DAYS} days')`;
const EXPIRES_AT = `CASE WHEN loans.status = 'reserved'
  THEN loans.status_since + interval '${RESERVATION_DAYS} days' END`;
const EXPIRED = `status = 'reserved' AND status_since <= now() - interval '${RESERVATION_DAYS} days'`;
const REASON = "SELECT reason FROM loan_events WHERE loan_id = loans.id ORDER BY created_at DESC LIMIT 1";
const LOAN_COLUMNS = `loans.*, (${OVERDUE}) AS overdue, (${REASON}) AS reason,
  (${PICKUP_PENDING}) AS pickup_pending, (${NEEDS_REVIEW}) AS needs_review,
  ${EXPIRES_AT} AS expires_at`;

// Reservations have no loan date yet
const NEWEST_FIRST = "COALESCE(loans.borrowed_at, loans.status_since) DESC, loans.id";

// In the same transaction as the change it records
// The dates each event changes. Fixed text, nothing from the request
const DATE_CHANGES: Partial<Record<LoanEventType, string>> = {
  handed_over: "borrowed_at = now(), due_at = now() + $<loanDays> * interval '1 day'",
  return_reported: "frozen_at = now()",
  report_withdrawn: "frozen_at = NULL",
  pickup_disputed: "frozen_at = now()",
  pickup_kept: "frozen_at = NULL",
  voided: "frozen_at = NULL",
  not_returned: "frozen_at = NULL", // It was late all along
  lost: "frozen_at = NULL",
  found: "returned_at = now()",
  // A confirmed return counts from the day it was reported
  returned: "returned_at = COALESCE(frozen_at, now()), frozen_at = NULL",
};

function addEvent(t: ITask<unknown>, loanId: string, type: LoanEventType, actorId: string, reason?: string) {
  return t.none("INSERT INTO loan_events (loan_id, type, actor_id, reason) VALUES ($1, $2, $3, $4)", [
    loanId,
    type,
    actorId,
    reason ?? null,
  ]);
}

export class LoanPostgresRepository implements LoanRepository {
  constructor(private db: IDatabase<unknown>) {}

  // Every transaction locks in the same order (user, item, loan), so they can't block each other
  reserve(userId: string, itemId: string, rules: LoanRules): Promise<Loan> {
    return this.db.tx(async (t) => {
      // Two requests from the same user go one after the other, so they can't both pass the limit
      await t.one("SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE", [userId]);

      const currentLoans = await t.any<Loan>(
        `SELECT ${LOAN_COLUMNS} FROM loans WHERE user_id = $1 AND status IN ($2:csv)`,
        [userId, OPEN_STATUSES],
      );
      assertCanBorrow(currentLoans, itemId, rules.maxActiveLoans);

      // Rejected ones don't count: that was the admin's decision. status_since is when they closed
      const closed = await t.any<{ status_since: Date }>(
        `SELECT status_since FROM loans
         WHERE user_id = $1 AND item_id = $2 AND status IN ('cancelled', 'expired')
           AND status_since > now() - interval '30 days'`,
        [userId, itemId],
      );
      assertNoReservationWait(
        closed.map((loan) => loan.status_since),
        new Date(),
      );

      // Checks and subtracts at once, so two requests can't take the last copy
      const item = await t.oneOrNone<Item>(
        `UPDATE items SET available_copies = available_copies - 1
         WHERE id = $1 AND hidden_at IS NULL AND available_copies > 0
         RETURNING *`,
        [itemId],
      );
      if (!item) {
        const visible = await t.oneOrNone("SELECT id FROM items WHERE id = $1 AND hidden_at IS NULL", [itemId]);
        throw visible ? new NoCopiesLeftError() : new ItemNotFoundError();
      }

      const loan = await t.one<Loan>(
        `INSERT INTO loans (user_id, item_id, item_title, status)
         VALUES ($<userId>, $<itemId>, $<title>, 'reserved')
         RETURNING ${LOAN_COLUMNS}`,
        { userId, itemId, title: item.title },
      );
      await addEvent(t, loan.id, "reserved", userId);
      return loan;
    });
  }

  async expireReservations(): Promise<void> {
    // It runs on many requests, and almost always there is nothing to do
    if (!(await this.db.oneOrNone(`SELECT 1 FROM loans WHERE ${EXPIRED} LIMIT 1`))) {
      return;
    }

    await this.db.tx(async (t) => {
      // Items before loans, and always in the same order
      await t.any(`SELECT id FROM items WHERE id IN (SELECT item_id FROM loans WHERE ${EXPIRED}) ORDER BY id FOR UPDATE`);

      // Only the rows this statement closes are counted, so no copy is added back twice.
      // Each one closes on the date it expired, not on the date someone noticed
      await t.none(
        `WITH expired AS (
           UPDATE loans SET status = 'expired', status_since = status_since + interval '${RESERVATION_DAYS} days'
           WHERE ${EXPIRED}
           RETURNING id, item_id, status_since
         ), logged AS (
           INSERT INTO loan_events (loan_id, type, created_at) SELECT id, 'expired', status_since FROM expired
         ), freed AS (
           SELECT item_id, count(*) AS copies FROM expired GROUP BY item_id
         )
         UPDATE items SET available_copies = available_copies + freed.copies
         FROM freed WHERE items.id = freed.item_id`,
      );
    });
  }

  findByUser(userId: string): Promise<Loan[]> {
    return this.db.any<Loan>(
      `SELECT ${LOAN_COLUMNS} FROM loans WHERE user_id = $1 ORDER BY ${NEWEST_FIRST}`,
      [userId],
    );
  }

  findById(id: string): Promise<Loan | null> {
    return this.db.oneOrNone<Loan>(`SELECT ${LOAN_COLUMNS} FROM loans WHERE id = $1`, [id]);
  }

  findReviewers(loan: Loan): Promise<Reviewers> {
    return this.db.one<Reviewers>(
      `WITH disputer AS (
         -- Only about the latest report
         SELECT (SELECT actor_id FROM loan_events WHERE loan_id = $1 AND type = 'not_received'
                 AND created_at > (SELECT max(created_at) FROM loan_events WHERE loan_id = $1 AND type = 'return_reported')
                 ORDER BY created_at DESC LIMIT 1) AS id
       )
       SELECT id AS disputer_id,
         EXISTS (SELECT 1 FROM users
           WHERE role = 'admin' AND users.id <> $2 AND users.id IS DISTINCT FROM disputer.id) AS has_other
       FROM disputer`,
      [loan.id, loan.user_id],
    );
  }

  transition(
    loan: Loan,
    action: LoanAction,
    actorId: string,
    details: { reason?: string | undefined; loanDays: number },
  ): Promise<Loan | null> {
    const dates = DATE_CHANGES[action.event];
    const window = action.onlyWhilePickupPending ? ` AND ${PICKUP_PENDING}` : "";

    return this.db.tx(async (t) => {
      // Item before loan, the same order as the other transactions
      await t.oneOrNone("SELECT id FROM items WHERE id = $1 FOR UPDATE", [loan.item_id]);

      // Only one request can leave a status, so copies and history change once
      const changed = await t.oneOrNone<{ id: string }>(
        `UPDATE loans SET status = $<to>, status_since = now()${dates ? `, ${dates}` : ""}
         WHERE id = $<id> AND status IN ($<from:csv>)${window}
         RETURNING id`,
        { id: loan.id, to: action.to, from: action.from, loanDays: details.loanDays },
      );
      if (!changed) return null;

      // Changes nothing if the item was permanently deleted
      await t.none(
        `UPDATE items SET total_copies = total_copies + $1, available_copies = available_copies + $2
         WHERE id = $3`,
        [action.totalCopies ?? 0, action.availableCopies, loan.item_id],
      );
      await addEvent(t, loan.id, action.event, actorId, details.reason);
      // Read after the event, so it brings the new reason
      return t.one<Loan>(`SELECT ${LOAN_COLUMNS} FROM loans WHERE id = $1`, [loan.id]);
    });
  }

  findAll(filters: LoanFilters = {}): Promise<LoanWithUser[]> {
    const conditions: string[] = [];
    if (filters.user_id) {
      conditions.push("loans.user_id = $<user_id>");
    }
    if (filters.status === "overdue") {
      conditions.push(OVERDUE);
    } else if (filters.status) {
      conditions.push("loans.status = $<status>");
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Never users.*, it includes password_hash
    return this.db.any<LoanWithUser>(
      `SELECT ${LOAN_COLUMNS}, users.name AS user_name, users.email AS user_email
       FROM loans JOIN users ON users.id = loans.user_id
       ${where}
       ORDER BY ${NEWEST_FIRST}`,
      { user_id: filters.user_id ?? null, status: filters.status ?? null },
    );
  }
}
