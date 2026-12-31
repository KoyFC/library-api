import type { Item, ItemPage, ItemQuery, ItemUpdate, NewItem } from "#contexts/items/domain/item.entity.js";
import { ItemNotFoundError } from "#contexts/items/domain/item.errors.js";
import type { ItemRepository } from "#contexts/items/infrastructure/item.repository.contract.js";

export class ItemService {
  constructor(private itemRepository: ItemRepository) {}

  async findPage(query: ItemQuery): Promise<ItemPage> {
    // Both queries run at the same time
    const [items, total] = await Promise.all([
      this.itemRepository.findAll(query),
      this.itemRepository.count(query),
    ]);
    return { items, total };
  }

  async findById(id: string, includeHidden: boolean): Promise<Item> {
    const item = await this.itemRepository.findById(id);
    if (!item || (item.hidden_at && !includeHidden)) {
      throw new ItemNotFoundError();
    }

    return item;
  }

  create(item: NewItem): Promise<Item> {
    return this.itemRepository.create(item);
  }

  async update(id: string, item: ItemUpdate): Promise<Item> {
    const updated = await this.itemRepository.update(id, item);
    if (!updated) {
      throw new ItemNotFoundError();
    }
    return updated;
  }

  async hide(id: string): Promise<void> {
    const hidden = await this.itemRepository.hide(id);
    if (!hidden) {
      throw new ItemNotFoundError();
    }
  }

  async restore(id: string): Promise<Item> {
    const item = await this.itemRepository.restore(id);
    if (!item) {
      throw new ItemNotFoundError();
    }
    return item;
  }

  deletePermanently(id: string, force: boolean, actorId: string): Promise<void> {
    return this.itemRepository.deletePermanently(id, force, actorId);
  }
}
