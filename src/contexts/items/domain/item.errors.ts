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

export class StockChangedError extends Error {
  constructor() {
    super("The number of copies has changed. Check it and save again");
    this.name = "StockChangedError";
  }
}

export class ItemNotHiddenError extends Error {
  constructor() {
    super("Hide the item before deleting it permanently");
    this.name = "ItemNotHiddenError";
  }
}

export class ItemOnLoanError extends Error {
  constructor(copies: number) {
    super(`Copies still on loan: ${copies}. Use ?force=true to delete the item anyway`);
    this.name = "ItemOnLoanError";
  }
}
