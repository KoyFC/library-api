import type { IDatabase } from "pg-promise";
import type { Item, ItemFilters, NewItem } from "#contexts/items/domain/item.entity.js";
import type { Repository } from "#contexts/shared/infrastructure/repository.contract.js";
import { PostgresDatabaseSingleton } from "#utils/db.js";

export class ItemPostgresRepository implements Repository<Item, NewItem, ItemFilters> {
  private db: IDatabase<unknown>;

  constructor(database?: IDatabase<unknown>) {
    this.db = database || PostgresDatabaseSingleton.getDB();
  }

  findAll(filters: ItemFilters = {}): Promise<Item[]> {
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

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    return this.db.any<Item>(`SELECT * FROM items ${where} ORDER BY title, id`, {
      // Escape \, % and _ so the user's input isn't treated as wildcards
      search: filters.search ? `%${filters.search.replace(/[\\%_]/g, "\\$&")}%` : null,
      type: filters.type ?? null,
    });
  }

  findById(id: string): Promise<Item | null> {
    return this.db.oneOrNone<Item>("SELECT * FROM items WHERE id = $1", [id]);
  }

  create(entity: NewItem): Promise<Item> {
    return this.db.one<Item>(
      `INSERT INTO items (type, title, creator, description, total_copies, available_copies)
       VALUES ($<type>, $<title>, $<creator>, $<description>, $<total_copies>, $<available_copies>)
       RETURNING *`,
      entity,
    );
  }

  async update(id: string, entity: Partial<NewItem>): Promise<Item | null> {
    const existing = await this.findById(id);
    if (!existing) {
      return null;
    }

    const item: Item = { ...existing, ...entity, id };

    return this.db.oneOrNone<Item>(
      `UPDATE items
       SET type = $<type>,
        title = $<title>,
        creator = $<creator>,
        description = $<description>,
        total_copies = $<total_copies>,
        available_copies = $<available_copies>
       WHERE id = $<id>
       RETURNING *`,
      item,
    );
  }

  delete(id: string): Promise<boolean> {
    return this.db.result(
      "DELETE FROM items WHERE id = $1",
      [id],
      (result) => result.rowCount > 0,
    );
  }
}
