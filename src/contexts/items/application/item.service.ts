import type { Item, ItemFilters, NewItem } from "#contexts/items/domain/item.entity.js";
import { InvalidStockError, ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import type { Repository } from "#contexts/shared/infrastructure/repository.contract.js";

// A full replacement, except available_copies: if it's missing we keep the current one
export type UpdateItemInput = Omit<NewItem, "available_copies"> & {
  available_copies?: number;
};

export class ItemService {
  constructor(private itemRepository: Repository<Item, NewItem, ItemFilters>) {}

  findAll(filters?: ItemFilters): Promise<Item[]> {
    return this.itemRepository.findAll(filters);
  }

  async findById(id: string): Promise<Item> {
    const item = await this.itemRepository.findById(id);
    if (!item) {
      throw new ItemNotFoundError();
    }

    return item;
  }

  async create(item: NewItem): Promise<Item> {
    this.assertValidStock(item.available_copies, item.total_copies);

    return this.itemRepository.create(item);
  }

  async update(id: string, data: UpdateItemInput): Promise<Item> {
    const existing = await this.findById(id);

    // Don't reset the stock: copies may be on loan
    const availableCopies = data.available_copies ?? existing.available_copies;
    this.assertValidStock(availableCopies, data.total_copies);

    const updated = await this.itemRepository.update(id, {
      ...data,
      available_copies: availableCopies,
    });
    // The item could have been deleted after we read it
    if (!updated) {
      throw new ItemNotFoundError();
    }

    return updated;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.itemRepository.delete(id);
    if (!deleted) {
      throw new ItemNotFoundError();
    }
  }

  // Checked here so the user gets a clear error instead of the DB's CHECK failing
  private assertValidStock(availableCopies: number, totalCopies: number): void {
    if (availableCopies > totalCopies) {
      throw new InvalidStockError(availableCopies, totalCopies);
    }
  }
}
