import { Router } from 'express';
import { StorageController } from '../controllers/storageController';
import { requireAuth } from '../middleware/auth';

export const createStorageRouter = (controller: StorageController) => {
  const router = Router();
  router.post('/sign', requireAuth, controller.getSignedUrl);
  return router;
};
