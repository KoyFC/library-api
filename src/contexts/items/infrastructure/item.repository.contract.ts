import type { Item, ItemFilters, ItemQuery, ItemUpdate, NewItem } from "#contexts/items/domain/item.entity.js";
import type { BaseRepository } from "#contexts/shared/infrastructure/repository.contract.js";

/**
 * update takes the whole item, because it is always replaced
 *
 * update throws StockChangedError if the total is not the expected one
 */
export interface ItemRepository extends BaseRepository<Item, NewItem, ItemQuery, ItemUpdate> {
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
