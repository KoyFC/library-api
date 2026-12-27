// T is the stored entity, TNew what you send to create it (no id, no generated fields), TFilters what findAll accepts
// and TUpdate what update accepts
export interface BaseRepository<T, TNew = T, TFilters = void, TUpdate = Partial<TNew>> {
  findAll(filters?: TFilters): Promise<T[]>;
  findById(id: string): Promise<T | null>;
  create(entity: TNew): Promise<T>;
  update(id: string, entity: TUpdate): Promise<T | null>;
}

// For entities that can also be deleted
export interface Repository<T, TNew = T, TFilters = void> extends BaseRepository<T, TNew, TFilters> {
  delete(id: string): Promise<boolean>;
}
