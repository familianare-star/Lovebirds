import { ReviewsService } from '../services/reviewsService';
import { asyncHandler } from '../utils/asyncHandler';

export class ReviewsController {
  constructor(private readonly service: ReviewsService) {}

  list = asyncHandler(async (req, res) => {
    const reviews = await this.service.listForActivity(Number(req.params.activityId));
    res.json(reviews);
  });

  upsert = asyncHandler(async (req, res) => {
    const review = await this.service.upsert(req.user!.id, req.body);
    res.status(201).json(review);
  });

  remove = asyncHandler(async (req, res) => {
    await this.service.remove(req.user!.id, Number(req.params.id));
    res.status(204).send();
  });
}
