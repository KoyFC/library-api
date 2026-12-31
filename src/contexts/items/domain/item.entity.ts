export type ItemType = "book" | "game";

export type Item = {
  id: string;
  type: ItemType;
  title: string;
  creator: string;
  description: string | null;
  total_copies: number;
  available_copies: number;
  created_at: Date;
  // null while the item is visible
  hidden_at: Date | null;
}

// The database generates id and created_at, and the API calculates available_copies
export type NewItem = Omit<Item, "id" | "created_at" | "available_copies" | "hidden_at">;

export type ItemUpdate = NewItem & {
  // The total the admin saw when they started editing. null skips the check
  expected_total_copies: number | null;
}

export type ItemFilters = {
  search?: string;
  type?: ItemType;
  available?: boolean;
  hidden?: boolean;
}

export type ItemSort = "title" | "creator" | "available" | "added";
export type SortOrder = "asc" | "desc";

export type ItemQuery = ItemFilters & {
  sort?: ItemSort;
  order?: SortOrder;
  limit?: number;
  offset?: number;
}

export type ItemPage = {
  items: Item[];
  // Every item that matches the filters, not only this page
  total: number;
}
