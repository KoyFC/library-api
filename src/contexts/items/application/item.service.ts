import type { Item, ItemFilters, NewItem } from "#contexts/items/domain/item.entity.js";
import { ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import type { ItemRepository } from "#contexts/items/infrastructure/item.repository.contract.js";

export class ItemService {
  constructor(private itemRepository: ItemRepository) {}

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

  create(item: NewItem): Promise<Item> {
    return this.itemRepository.create(item);
  }

  async update(id: string, item: NewItem): Promise<Item> {
    const updated = await this.itemRepository.update(id, item);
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
}
