/**
 * Operations every repository has
 *
 * @typeParam T - Stored entity
 * @typeParam TNew - What you send to create it, without generated fields
 * @typeParam TFilters - What findAll accepts
 * @typeParam TUpdate - What update accepts
 */
export interface BaseRepository<T, TNew = T, TFilters = void, TUpdate = Partial<TNew>> {
  findAll(filters?: TFilters): Promise<T[]>;
  /** null if it doesn't exist */
  findById(id: string): Promise<T | null>;
  create(entity: TNew): Promise<T>;
  /** null if it doesn't exist */
  update(id: string, entity: TUpdate): Promise<T | null>;
}

/** For entities that can also be deleted */
export interface Repository<T, TNew = T, TFilters = void> extends BaseRepository<T, TNew, TFilters> {
  /** false if it doesn't exist */
  delete(id: string): Promise<boolean>;
}
