import type { IDatabase } from "pg-promise";
import type { Item } from "#contexts/items/domain/item.entity.js";
import { ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import type { Loan, LoanFilters, LoanRules, LoanStatus, LoanWithUser } from "#contexts/loans/domain/loan.entity.js";
import { NoCopiesLeftError } from "#contexts/loans/domain/loan.errors.js";
import { assertCanBorrow } from "#contexts/loans/domain/loan-policy.js";
import type { LoanRepository } from "#contexts/loans/infrastructure/loan.repository.contract.js";

// Overdue is worked out on each read, so nothing has to update it when the date passes
const LOAN_COLUMNS = "loans.*, (loans.returned_at IS NULL AND loans.due_at <= now()) AS overdue";

const STATUS_CONDITIONS: Record<LoanStatus, string> = {
  active: "loans.returned_at IS NULL",
  overdue: "loans.returned_at IS NULL AND loans.due_at <= now()",
  returned: "loans.returned_at IS NOT NULL",
};

export class LoanPostgresRepository implements LoanRepository {
  constructor(private db: IDatabase<unknown>) {}

  // Every transaction locks in the same order (user, item, loan), so they can't block each other
  borrow(userId: string, itemId: string, rules: LoanRules): Promise<Loan> {
    return this.db.tx(async (t) => {
      // Two requests from the same user go one after the other, so they can't both pass the limit
      await t.one("SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE", [userId]);

      const activeLoans = await t.any<Loan>(
        `SELECT ${LOAN_COLUMNS} FROM loans WHERE user_id = $1 AND returned_at IS NULL`,
        [userId],
      );
      assertCanBorrow(activeLoans, itemId, rules.maxActiveLoans);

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

      return t.one<Loan>(
        `INSERT INTO loans (user_id, item_id, item_title, due_at)
         VALUES ($<userId>, $<itemId>, $<title>, now() + $<loanDays> * interval '1 day')
         RETURNING ${LOAN_COLUMNS}`,
        { userId, itemId, title: item.title, loanDays: rules.loanDays },
      );
    });
  }

  findByUser(userId: string): Promise<Loan[]> {
    return this.db.any<Loan>(
      `SELECT ${LOAN_COLUMNS} FROM loans WHERE user_id = $1 ORDER BY borrowed_at DESC, id`,
      [userId],
    );
  }

  findById(id: string): Promise<Loan | null> {
    return this.db.oneOrNone<Loan>(`SELECT ${LOAN_COLUMNS} FROM loans WHERE id = $1`, [id]);
  }

  markReturned(loan: Loan): Promise<Loan | null> {
    return this.db.tx(async (t) => {
      // Item before loan, the same order as the other transactions
      await t.oneOrNone("SELECT id FROM items WHERE id = $1 FOR UPDATE", [loan.item_id]);

      // Only one request can go from NULL to a date, so the copy is added back once
      const returned = await t.oneOrNone<Loan>(
        `UPDATE loans SET returned_at = now()
         WHERE id = $1 AND returned_at IS NULL
         RETURNING ${LOAN_COLUMNS}`,
        [loan.id],
      );
      if (returned) {
        // Changes nothing if the item was permanently deleted
        await t.none("UPDATE items SET available_copies = available_copies + 1 WHERE id = $1", [loan.item_id]);
      }
      return returned;
    });
  }

  findAll(filters: LoanFilters = {}): Promise<LoanWithUser[]> {
    const conditions: string[] = [];
    if (filters.user_id) {
      conditions.push("loans.user_id = $<user_id>");
    }
    if (filters.status) {
      conditions.push(STATUS_CONDITIONS[filters.status]);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Never users.*, it includes password_hash
    return this.db.any<LoanWithUser>(
      `SELECT ${LOAN_COLUMNS}, users.name AS user_name, users.email AS user_email
       FROM loans JOIN users ON users.id = loans.user_id
       ${where}
       ORDER BY loans.borrowed_at DESC, loans.id`,
      { user_id: filters.user_id ?? null },
    );
  }
}
