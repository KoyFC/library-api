import type { Item, ItemFilters, NewItem } from "#contexts/items/domain/item.entity.js";

// Not the generic Repository: it allows partial updates, but an item is always replaced whole,
// and items are going to be hidden instead of simply deleted
export interface ItemRepository {
  findAll(filters?: ItemFilters): Promise<Item[]>;
  findById(id: string): Promise<Item | null>;
  create(item: NewItem): Promise<Item>;
  // null if the item doesn't exist
  update(id: string, item: NewItem): Promise<Item | null>;
  delete(id: string): Promise<boolean>;
}
