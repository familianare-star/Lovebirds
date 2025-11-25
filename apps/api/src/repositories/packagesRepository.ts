import { eq } from 'drizzle-orm';
import { packagesTable } from '@lovebirds/shared';
import type { Database } from '../config/db';
import { DrizzleRepository } from './storage';

export class PackagesRepository extends DrizzleRepository<typeof packagesTable> {
  constructor(db: Database) {
    super(db, packagesTable, packagesTable.id);
  }

  async findActive() {
    return this.db.select().from(packagesTable).where(eq(packagesTable.status, 'active'));
  }
}
