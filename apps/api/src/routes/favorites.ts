import { Router } from 'express';
import { FavoritesController } from '../controllers/favoritesController';
import { requireAuth } from '../middleware/auth';

export const createFavoritesRouter = (controller: FavoritesController) => {
  const router = Router();
  router.use(requireAuth);
  router.get('/', controller.list);
  router.post('/', controller.toggle);
  return router;
};
