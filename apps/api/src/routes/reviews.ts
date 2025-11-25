import { Router } from 'express';
import { ReviewsController } from '../controllers/reviewsController';
import { requireAuth } from '../middleware/auth';

export const createReviewsRouter = (controller: ReviewsController) => {
  const router = Router({ mergeParams: true });
  router.get('/', controller.list);
  router.post('/', requireAuth, controller.upsert);
  router.delete('/:id', requireAuth, controller.remove);
  return router;
};
