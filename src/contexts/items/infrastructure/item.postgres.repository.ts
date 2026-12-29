import type { IDatabase } from "pg-promise";
import type { Item, ItemQuery, ItemSort, NewItem } from "#contexts/items/domain/item.entity.js";
import {
  ItemNotFoundError,
  ItemNotHiddenError,
  ItemOnLoanError,
  StockBelowLoansError,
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

export class ItemPostgresRepository implements ItemRepository {
  constructor(private db: IDatabase<unknown>) {}

  findAll(query: ItemQuery = {}): Promise<Item[]> {
    // ILIKE is LIKE without case sensitivity. % is so that '%harry%' matches 'harry' anywhere in the string
    const conditions: string[] = [];

    if (query.search) {
      conditions.push("(title ILIKE $<search> OR creator ILIKE $<search>)");
    }
    if (query.type) {
      conditions.push("type = $<type>");
    }
    if (query.available) {
      conditions.push("available_copies > 0");
    }
    if (query.hidden !== undefined) {
      conditions.push(query.hidden ? "hidden_at IS NOT NULL" : "hidden_at IS NULL");
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const column = SORT_COLUMNS[query.sort ?? "title"];
    const direction = query.order === "desc" ? "DESC" : "ASC";

    // title and id break ties, so the order is always the same
    return this.db.any<Item>(`SELECT * FROM items ${where} ORDER BY ${column} ${direction}, title, id`, {
      // Escape \, % and _ so the user's input isn't treated as wildcards
      search: query.search ? `%${query.search.replace(/[\\%_]/g, "\\$&")}%` : null,
      type: query.type ?? null,
    });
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

  async update(id: string, item: NewItem): Promise<Item | null> {
    try {
      // available_copies moves with the total in the same UPDATE, so a loan at the same time isn't lost
      return await this.db.oneOrNone<Item>(
        `UPDATE items
         SET type = $<type>,
          title = $<title>,
          creator = $<creator>,
          description = $<description>,
          total_copies = $<total_copies>,
          available_copies = available_copies + ($<total_copies> - total_copies)
         WHERE id = $<id>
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

  deletePermanently(id: string, force: boolean): Promise<void> {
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
        "SELECT count(*)::int AS count FROM loans WHERE item_id = $1 AND returned_at IS NULL",
        [id],
      );
      if (count > 0 && !force) {
        throw new ItemOnLoanError(count);
      }

      // The loans stay, with item_id set to NULL
      await t.none("DELETE FROM items WHERE id = $1", [id]);
    });
  }
}
