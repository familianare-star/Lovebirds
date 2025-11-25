import { eq } from 'drizzle-orm';
import { users } from '@lovebirds/shared';
import type { Database } from '../config/db';
import { DrizzleRepository } from './storage';

export class UsersRepository extends DrizzleRepository<typeof users> {
  constructor(db: Database) {
    super(db, users, users.id);
  }

  async findByEmail(email: string) {
    const [record] = await this.db.select().from(users).where(eq(users.email, email));
    return record ?? null;
  }
}
