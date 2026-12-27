export class ItemNotFoundError extends Error {
  constructor() {
    super("Item not found");
    this.name = "ItemNotFoundError";
  }
}

export class StockBelowLoansError extends Error {
  constructor() {
    super("total_copies can't be lower than the copies on loan");
    this.name = "StockBelowLoansError";
  }
}
