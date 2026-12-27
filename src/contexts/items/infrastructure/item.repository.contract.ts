import type { Item, ItemFilters, NewItem } from "#contexts/items/domain/item.entity.js";
import type { BaseRepository } from "#contexts/shared/infrastructure/repository.contract.js";

// update takes a NewItem, because an item is always replaced whole
export interface ItemRepository extends BaseRepository<Item, NewItem, ItemFilters, NewItem> {
  // false if the item doesn't exist
  hide(id: string): Promise<boolean>;
  restore(id: string): Promise<Item | null>;
  // Only hidden items: force deletes it even with copies on loan
  deletePermanently(id: string, force: boolean): Promise<void>;
}
