import { Router } from 'express';
import { requireAuth, requireRoles } from '../middleware/auth';
import { ActivitiesController } from '../controllers/activitiesController';

export const createActivitiesRouter = (controller: ActivitiesController) => {
  const router = Router();
  router.get('/', controller.list);
  router.get('/:id', controller.show);
  router.get('/:id/similar', controller.similar);

  router.post('/', requireAuth, requireRoles(['admin', 'partner']), controller.create);
  router.put('/:id', requireAuth, requireRoles(['admin', 'partner']), controller.update);

  return router;
};
