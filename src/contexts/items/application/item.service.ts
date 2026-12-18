import type { Item, ItemFilters, NewItem } from "#contexts/items/domain/item.entity.js";
import type { Repository } from "#contexts/shared/infrastructure/repository.contract.js";
import { HttpError } from "#utils/http-error.js";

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
      throw new HttpError(404, "Item not found");
    }

    return item;
  }

  create(item: NewItem): Promise<Item> {
    return this.itemRepository.create(item);
  }

  async update(id: string, data: UpdateItemInput): Promise<Item> {
    const existing = await this.findById(id);

    // Don't reset the stock: copies may be on loan
    const availableCopies = data.available_copies ?? existing.available_copies;

    // Check it here so the user gets a 400 instead of the DB's CHECK failing with a 500
    if (availableCopies > data.total_copies) {
      throw new HttpError(
        400,
        `available_copies (${availableCopies}) cannot be greater than total_copies (${data.total_copies})`,
      );
    }

    const updated = await this.itemRepository.update(id, {
      ...data,
      available_copies: availableCopies,
    });
    // The item could have been deleted after we read it
    if (!updated) {
      throw new HttpError(404, "Item not found");
    }

    return updated;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.itemRepository.delete(id);
    if (!deleted) {
      throw new HttpError(404, "Item not found");
    }
  }
}
