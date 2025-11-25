import { Router } from 'express';
import { QuizController } from '../controllers/quizController';
import { requireAuth } from '../middleware/auth';

export const createQuizRouter = (controller: QuizController) => {
  const router = Router();
  router.post('/', requireAuth, controller.submit);
  return router;
};
