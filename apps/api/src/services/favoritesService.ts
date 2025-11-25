import { z } from 'zod';
import { FavoritesRepository } from '../repositories/favoritesRepository';
import { ActivityRepository } from '../repositories/activityRepository';
import { UserService } from './userService';

const favoriteSchema = z.object({
  activityId: z.number().int().positive(),
});

export class FavoritesService {
  constructor(
    private readonly repository: FavoritesRepository,
    private readonly activityRepository: ActivityRepository,
    private readonly userService: UserService,
  ) {}

  async list(userId: number) {
    const rows = await this.repository.findWithActivities(userId);
    return rows.map(row => ({
      id: row.favorite.id,
      createdAt: row.favorite.createdAt,
      activity: row.activity,
    }));
  }

  async toggle(userId: number, payload: unknown) {
    const { activityId } = favoriteSchema.parse(payload);
    const activity = await this.activityRepository.findById(activityId);
    if (!activity) {
      throw new Error('Activity not found');
    }
    const existing = await this.repository.findByUserAndActivity(userId, activityId);
    if (existing) {
      await this.repository.delete(existing.id);
      await this.userService.incrementPoints(userId, -5);
      return { favorited: false };
    }
    await this.repository.create({ activityId, userId });
    await this.userService.incrementPoints(userId, 5);
    return { favorited: true };
  }
}
