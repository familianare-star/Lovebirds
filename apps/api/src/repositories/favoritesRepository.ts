import { and, eq } from 'drizzle-orm';
import { favorites, activities } from '@lovebirds/shared';
import type { Database } from '../config/db';
import { DrizzleRepository } from './storage';

export class FavoritesRepository extends DrizzleRepository<typeof favorites> {
  constructor(db: Database) {
    super(db, favorites, favorites.id);
  }

  async findByUser(userId: number) {
    return this.db.select().from(favorites).where(eq(favorites.userId, userId));
  }

  async findWithActivities(userId: number) {
    return this.db
      .select({ favorite: favorites, activity: activities })
      .from(favorites)
      .leftJoin(activities, eq(activities.id, favorites.activityId))
      .where(eq(favorites.userId, userId));
  }

  async findByUserAndActivity(userId: number, activityId: number) {
    const [record] = await this.db
      .select()
      .from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.activityId, activityId)));
    return record ?? null;
  }
}
