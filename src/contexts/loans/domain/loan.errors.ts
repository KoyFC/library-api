export class LoanNotFoundError extends Error {
  constructor() {
    super("Loan not found");
    this.name = "LoanNotFoundError";
  }
}

export class LoanActionForbiddenError extends Error {
  constructor() {
    super("Only admins can do this");
    this.name = "LoanActionForbiddenError";
  }
}

// Valid requests that the current loans or stock don't allow
export class LoanConflictError extends Error {}

export class NoCopiesLeftError extends LoanConflictError {
  constructor() {
    super("There are no copies left");
    this.name = "NoCopiesLeftError";
  }
}

export class ItemAlreadyBorrowedError extends LoanConflictError {
  constructor() {
    super("You already have this item on loan");
    this.name = "ItemAlreadyBorrowedError";
  }
}

export class ItemAlreadyReservedError extends LoanConflictError {
  constructor() {
    super("You already have this item reserved");
    this.name = "ItemAlreadyReservedError";
  }
}

export class LoanLimitError extends LoanConflictError {
  constructor(maxActiveLoans: number) {
    super(`You can't have more than ${maxActiveLoans} items on loan or reserved`);
    this.name = "LoanLimitError";
  }
}

export class OverdueLoansError extends LoanConflictError {
  constructor() {
    super("Return your overdue items before borrowing more");
    this.name = "OverdueLoansError";
  }
}

export class LoanNotOnLoanError extends LoanConflictError {
  constructor() {
    super("This item is not on loan");
    this.name = "LoanNotOnLoanError";
  }
}

// The message depends on the action, see loan-actions.ts
export class LoanActionNotAllowedError extends LoanConflictError {
  constructor(message: string) {
    super(message);
    this.name = "LoanActionNotAllowedError";
  }
}
