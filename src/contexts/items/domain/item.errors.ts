export class ItemNotFoundError extends Error {
  constructor() {
    super("Item not found");
    this.name = "ItemNotFoundError";
  }
}

export class InvalidStockError extends Error {
  constructor(availableCopies: number, totalCopies: number) {
    super(`available_copies (${availableCopies}) cannot be greater than total_copies (${totalCopies})`);
    this.name = "InvalidStockError";
  }
}
