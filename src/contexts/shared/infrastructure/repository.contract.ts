// T is the stored entity, TNew what you send to create it (no id, no generated fields) and TFilters what findAll accepts
export interface Repository<T, TNew = T, TFilters = void> {
  findAll(filters?: TFilters): Promise<T[]>;
  findById(id: string): Promise<T | null>;
  create(entity: TNew): Promise<T>;
  update(id: string, entity: Partial<TNew>): Promise<T | null>;
  delete(id: string): Promise<boolean>;
}
