import { moderateContent } from '../integrations/ai';
import { ReviewsRepository } from '../repositories/reviewsRepository';
import { ActivityRepository } from '../repositories/activityRepository';
import { UserService } from './userService';
import { z } from 'zod';

const reviewInputSchema = z.object({
  activityId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

export class ReviewsService {
  constructor(
    private readonly repository: ReviewsRepository,
    private readonly activityRepository: ActivityRepository,
    private readonly userService: UserService,
  ) {}

  async listForActivity(activityId: number) {
    return this.repository.listByActivity(activityId);
  }

  async upsert(userId: number, payload: unknown) {
    const data = reviewInputSchema.parse(payload);
    const activity = await this.activityRepository.findById(data.activityId);
    if (!activity) {
      throw new Error('Activity not found');
    }
    const moderation = await moderateContent(data.comment ?? '');
    if (moderation.flagged) {
      throw new Error('Review failed moderation');
    }
    const existing = await this.repository.findByUserAndActivity(userId, data.activityId);
    if (existing) {
      return this.repository.update(existing.id, { rating: data.rating, comment: data.comment });
    }
    const review = await this.repository.create({ ...data, userId });
    await this.userService.incrementPoints(userId, 10);
    return review;
  }

  async remove(userId: number, reviewId: number) {
    const review = await this.repository.findById(reviewId);
    if (!review || review.userId !== userId) {
      throw new Error('Review not found');
    }
    await this.repository.delete(reviewId);
  }
}
