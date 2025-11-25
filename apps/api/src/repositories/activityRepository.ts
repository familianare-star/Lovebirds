import { and, eq, ilike, sql } from 'drizzle-orm';
import { activities } from '@lovebirds/shared';
import type { PriceRange, ActivityStatus } from '@lovebirds/shared';
import type { Database } from '../config/db';
import { DrizzleRepository } from './storage';

export type ActivitySearchFilters = {
  category?: string;
  priceRange?: PriceRange;
  status?: ActivityStatus;
  search?: string;
  limit?: number;
  offset?: number;
};

export type LocationFilter = {
  latitude: number;
  longitude: number;
  radiusMiles: number;
};

export class ActivityRepository extends DrizzleRepository<typeof activities> {
  constructor(db: Database) {
    super(db, activities, activities.id);
  }

  async search(filters: ActivitySearchFilters, location?: LocationFilter) {
    const conditions = [];
    if (filters.status) {
      conditions.push(eq(activities.status, filters.status));
    }
    if (filters.category) {
      conditions.push(eq(activities.category, filters.category));
    }
    if (filters.priceRange) {
      conditions.push(eq(activities.priceRange, filters.priceRange));
    }
    if (filters.search) {
      conditions.push(ilike(activities.title, `%${filters.search}%`));
    }
    const query = this.db.select().from(activities);

    if (conditions.length) {
      query.where(and(...conditions));
    }

    if (location) {
      query.orderBy(
        sql`(
          3959 * acos(
            cos(radians(${location.latitude})) *
            cos(radians(${activities.latitude})) *
            cos(radians(${activities.longitude}) - radians(${location.longitude})) +
            sin(radians(${location.latitude})) *
            sin(radians(${activities.latitude}))
          )
        )`,
      );
    } else {
      query.orderBy(activities.createdAt);
    }

    if (filters.limit) {
      query.limit(filters.limit);
    }
    if (filters.offset) {
      query.offset(filters.offset);
    }

    return await query;
  }
}
