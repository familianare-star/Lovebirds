import { Router } from 'express';
import { PremiumController } from '../controllers/premiumController';
import { requireAuth } from '../middleware/auth';

export const createPremiumRouter = (controller: PremiumController) => {
  const router = Router();
  router.post('/checkout', requireAuth, controller.checkout);
  return router;
};
