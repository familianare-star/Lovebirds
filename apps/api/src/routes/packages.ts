import { Router } from 'express';
import { PackagesController } from '../controllers/packagesController';
import { requireAuth } from '../middleware/auth';

export const createPackagesRouter = (controller: PackagesController) => {
  const router = Router();
  router.get('/', controller.list);
  router.post('/checkout', requireAuth, controller.checkout);
  return router;
};
