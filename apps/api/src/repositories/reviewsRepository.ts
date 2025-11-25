import { and, desc, eq } from 'drizzle-orm';
import { reviews } from '@lovebirds/shared';
import type { Database } from '../config/db';
import { DrizzleRepository } from './storage';

export class ReviewsRepository extends DrizzleRepository<typeof reviews> {
  constructor(db: Database) {
    super(db, reviews, reviews.id);
  }

  async listByActivity(activityId: number) {
    return this.db.select().from(reviews).where(eq(reviews.activityId, activityId)).orderBy(desc(reviews.createdAt));
  }

  async findByUserAndActivity(userId: number, activityId: number) {
    const [record] = await this.db
      .select()
      .from(reviews)
      .where(and(eq(reviews.userId, userId), eq(reviews.activityId, activityId)));
    return record ?? null;
  }
}
