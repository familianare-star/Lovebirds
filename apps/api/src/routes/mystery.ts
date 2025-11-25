import { Router } from 'express';
import { MysteryController } from '../controllers/mysteryController';
import { requireAuth } from '../middleware/auth';

export const createMysteryRouter = (controller: MysteryController) => {
  const router = Router();
  router.post('/', requireAuth, controller.generate);
  return router;
};
