import { eq } from 'drizzle-orm';
import type { PgTableWithColumns } from 'drizzle-orm/pg-core';
import type { Database } from '../config/db';

export interface IStorage<TRecord, TCreate, TUpdate> {
  findById(id: number): Promise<TRecord | null>;
  findMany(params?: { limit?: number; offset?: number }): Promise<TRecord[]>;
  create(data: TCreate): Promise<TRecord>;
  update(id: number, data: TUpdate): Promise<TRecord | null>;
  delete(id: number): Promise<void>;
}

export class DrizzleRepository<
  TTable extends PgTableWithColumns<any>,
  TRecord = TTable['_']['inferSelect'],
  TCreate = TTable['_']['inferInsert'],
  TUpdate = Partial<TCreate>,
> implements IStorage<TRecord, TCreate, TUpdate>
{
  constructor(
    protected readonly db: Database,
    protected readonly table: TTable,
    protected readonly idColumn: TTable['_']['columns'][keyof TTable['_']['columns']],
  ) {}

  async findById(id: number) {
    const [record] = await this.db.select().from(this.table).where(eq(this.idColumn, id));
    return (record as TRecord) ?? null;
  }

  async findMany(params?: { limit?: number; offset?: number }) {
    const query = this.db.select().from(this.table);
    if (params?.limit !== undefined) {
      query.limit(params.limit);
    }
    if (params?.offset !== undefined) {
      query.offset(params.offset);
    }
    return (await query) as TRecord[];
  }

  async create(data: TCreate) {
    const [record] = await this.db
      .insert(this.table)
      .values(data as TTable['_']['inferInsert'])
      .returning();
    return record as TRecord;
  }

  async update(id: number, data: TUpdate) {
    const [record] = await this.db
      .update(this.table)
      .set(data)
      .where(eq(this.idColumn, id))
      .returning();
    return (record as TRecord) ?? null;
  }

  async delete(id: number) {
    await this.db.delete(this.table).where(eq(this.idColumn, id));
  }
}
