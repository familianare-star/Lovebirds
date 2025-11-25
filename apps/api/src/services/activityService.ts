import {
  Activity,
  activitiesInsertSchema,
  ActivityStatus,
  PriceRange,
  activities,
} from '@lovebirds/shared';
import { z } from 'zod';
import { ActivityRepository } from '../repositories/activityRepository';
import { parsePagination } from '../utils/pagination';

const listParamsSchema = z.object({
  category: z.string().optional(),
  priceRange: z.enum(['$', '$$', '$$$', '$$$$']).optional(),
  status: z.enum(['pending', 'approved', 'rejected'] as const).optional(),
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  radiusMiles: z.coerce.number().optional(),
});

export class ActivityService {
  constructor(private readonly repository: ActivityRepository) {}

  async listActivities(rawParams: unknown) {
    const params = listParamsSchema.parse(rawParams ?? {});
    const { limit, offset, page } = parsePagination(
      params.page?.toString(),
      params.limit?.toString(),
    );
    const location =
      params.latitude !== undefined && params.longitude !== undefined
        ? {
            latitude: params.latitude,
            longitude: params.longitude,
            radiusMiles: params.radiusMiles ?? 25,
          }
        : undefined;

    const items = await this.repository.search(
      {
        category: params.category,
        priceRange: params.priceRange as PriceRange | undefined,
        status: (params.status ?? 'approved') as ActivityStatus,
        search: params.search,
        limit,
        offset,
      },
      location,
    );

    return { items, page, limit };
  }

  async getActivity(id: number) {
    const activity = await this.repository.findById(id);
    if (!activity) {
      throw new Error('Activity not found');
    }
    return activity;
  }

  async createActivity(payload: unknown) {
    const data = activitiesInsertSchema.parse(payload) as typeof activities.$inferInsert;
    const { id: _id, ...rest } = data;
    return this.repository.create({
      ...rest,
      status: 'pending',
    });
  }

  async updateActivity(id: number, payload: Partial<Activity>) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error('Activity not found');
    }
    return this.repository.update(id, payload);
  }

  async recommendSimilar(activityId: number) {
    const activity = await this.repository.findById(activityId);
    if (!activity) {
      return [];
    }
    const { items } = await this.listActivities({
      category: activity.category,
      limit: 5,
      status: 'approved',
    });
    return items.filter(item => item.id !== activityId).slice(0, 3);
  }
}
