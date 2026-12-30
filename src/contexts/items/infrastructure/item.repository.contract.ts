import type { Item, ItemFilters, ItemQuery, NewItem } from "#contexts/items/domain/item.entity.js";
import type { BaseRepository } from "#contexts/shared/infrastructure/repository.contract.js";

/** update takes a NewItem, because an item is always replaced whole */
export interface ItemRepository extends BaseRepository<Item, NewItem, ItemQuery, NewItem> {
  /** How many items match the filters, ignoring pages */
  count(filters: ItemFilters): Promise<number>;
  /**
   * Marks the item as hidden, keeping the first date if it already was
   *
   * @returns false if the item doesn't exist
   */
  hide(id: string): Promise<boolean>;
  /** null if the item doesn't exist */
  restore(id: string): Promise<Item | null>;
  /**
   * Removes a hidden item for good. Its loans are kept
   *
   * @param force - Delete it even with copies on loan or reserved. Reservations are rejected
   * @param actorId - The admin, saved in the history of those reservations
   * @throws {ItemNotFoundError}
   * @throws {ItemNotHiddenError}
   * @throws {ItemOnLoanError} If there are copies on loan and force is false
   */
  deletePermanently(id: string, force: boolean, actorId: string): Promise<void>;
}
