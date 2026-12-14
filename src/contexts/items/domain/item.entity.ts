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
}

// The database generates id and created_at automatically
export type NewItem = Omit<Item, "id" | "created_at">;

export type ItemFilters = {
  search?: string;
  type?: ItemType;
  available?: boolean;
}
