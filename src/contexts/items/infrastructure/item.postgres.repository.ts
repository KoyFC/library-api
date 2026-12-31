import { OPEN_STATUSES } from "#contexts/loans/domain/loan.entity.js";
import type { IDatabase } from "pg-promise";
import type { Item, ItemFilters, ItemQuery, ItemSort, ItemUpdate, NewItem } from "#contexts/items/domain/item.entity.js";
import {
  ItemNotFoundError,
  ItemNotHiddenError,
  ItemOnLoanError,
  StockBelowLoansError,
  StockChangedError,
} from "#contexts/items/domain/item.errors.js";
import type { ItemRepository } from "#contexts/items/infrastructure/item.repository.contract.js";
import { CHECK_VIOLATION, hasPostgresCode } from "#utils/postgres-error.js";

// Only these names reach the SQL, never the text the client sent
const SORT_COLUMNS: Record<ItemSort, string> = {
  title: "title",
  creator: "creator",
  available: "available_copies",
  added: "created_at",
};

// Shared by the list and the total, so they always match
function buildFilters(filters: ItemFilters) {
  // ILIKE is LIKE without case sensitivity. % is so that '%harry%' matches 'harry' anywhere in the string
  const conditions: string[] = [];

  if (filters.search) {
    conditions.push("(title ILIKE $<search> OR creator ILIKE $<search>)");
  }
  if (filters.type) {
    conditions.push("type = $<type>");
  }
  if (filters.available) {
    conditions.push("available_copies > 0");
  }
  if (filters.hidden !== undefined) {
    conditions.push(filters.hidden ? "hidden_at IS NOT NULL" : "hidden_at IS NULL");
  }

  return {
    where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    values: {
      // Escape \, % and _ so the user's input isn't treated as wildcards
      search: filters.search ? `%${filters.search.replace(/[\\%_]/g, "\\$&")}%` : null,
      type: filters.type ?? null,
    },
  };
}

export class ItemPostgresRepository implements ItemRepository {
  constructor(private db: IDatabase<unknown>) {}

  findAll(query: ItemQuery = {}): Promise<Item[]> {
    const { where, values } = buildFilters(query);
    const column = SORT_COLUMNS[query.sort ?? "title"];
    const direction = query.order === "desc" ? "DESC" : "ASC";

    // title and id break ties, so an item is never on two pages. A null limit means no limit
    return this.db.any<Item>(
      `SELECT * FROM items ${where}
       ORDER BY ${column} ${direction}, title, id
       LIMIT $<limit> OFFSET $<offset>`,
      { ...values, limit: query.limit ?? null, offset: query.offset ?? 0 },
    );
  }

  async count(filters: ItemFilters): Promise<number> {
    const { where, values } = buildFilters(filters);
    // ::int because count comes back as a string
    const { total } = await this.db.one<{ total: number }>(`SELECT count(*)::int AS total FROM items ${where}`, values);
    return total;
  }

  findById(id: string): Promise<Item | null> {
    return this.db.oneOrNone<Item>("SELECT * FROM items WHERE id = $1", [id]);
  }

  // A new item has every copy available
  create(item: NewItem): Promise<Item> {
    return this.db.one<Item>(
      `INSERT INTO items (type, title, creator, description, total_copies, available_copies)
       VALUES ($<type>, $<title>, $<creator>, $<description>, $<total_copies>, $<total_copies>)
       RETURNING *`,
      item,
    );
  }

  async update(id: string, item: ItemUpdate): Promise<Item | null> {
    let updated: Item | null;
    try {
      // available_copies moves with the total in the same UPDATE, so a loan at the same time isn't lost
      updated = await this.db.oneOrNone<Item>(
        `UPDATE items
         SET type = $<type>,
          title = $<title>,
          creator = $<creator>,
          description = $<description>,
          total_copies = $<total_copies>,
          available_copies = available_copies + ($<total_copies> - total_copies)
         WHERE id = $<id>
          AND ($<expected_total_copies>::int IS NULL OR total_copies = $<expected_total_copies>)
         RETURNING *`,
        { ...item, id },
      );
    } catch (error) {
      // The CHECK fails when available_copies would go below 0
      if (hasPostgresCode(error, CHECK_VIOLATION)) {
        throw new StockBelowLoansError();
      }
      throw error;
    }

    // No row changed: the item is gone, or its total is not the expected one
    if (!updated && item.expected_total_copies !== null && (await this.findById(id))) {
      throw new StockChangedError();
    }
    return updated;
  }

  // COALESCE keeps the first date if it was already hidden
  hide(id: string): Promise<boolean> {
    return this.db.result(
      "UPDATE items SET hidden_at = COALESCE(hidden_at, now()) WHERE id = $1",
      [id],
      (result) => result.rowCount > 0,
    );
  }

  restore(id: string): Promise<Item | null> {
    return this.db.oneOrNone<Item>("UPDATE items SET hidden_at = NULL WHERE id = $1 RETURNING *", [id]);
  }

  deletePermanently(id: string, force: boolean, actorId: string): Promise<void> {
    return this.db.tx(async (t) => {
      // Locked until the end, so nobody restores or borrows it meanwhile
      const item = await t.oneOrNone<Item>("SELECT * FROM items WHERE id = $1 FOR UPDATE", [id]);
      if (!item) {
        throw new ItemNotFoundError();
      }
      if (!item.hidden_at) {
        throw new ItemNotHiddenError();
      }

      // ::int because count comes back as a string
      const { count } = await t.one<{ count: number }>(
        "SELECT count(*)::int AS count FROM loans WHERE item_id = $1 AND status IN ($2:csv)",
        [id, OPEN_STATUSES],
      );
      if (count > 0 && !force) {
        throw new ItemOnLoanError(count);
      }

      // Nobody can pick up an item that no longer exists
      await t.none(
        `WITH rejected AS (
           UPDATE loans SET status = 'rejected', status_since = now()
           WHERE item_id = $1 AND status = 'reserved'
           RETURNING id
         )
         INSERT INTO loan_events (loan_id, type, actor_id, reason)
         SELECT id, 'rejected', $2, 'Item deleted' FROM rejected`,
        [id, actorId],
      );

      // The loans stay, with item_id set to NULL
      await t.none("DELETE FROM items WHERE id = $1", [id]);
    });
  }
}
