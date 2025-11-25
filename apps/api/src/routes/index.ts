import { Router } from 'express';
import { createActivitiesRouter } from './activities';
import { createFavoritesRouter } from './favorites';
import { createReviewsRouter } from './reviews';
import { createQuizRouter } from './quiz';
import { createMysteryRouter } from './mystery';
import { createPackagesRouter } from './packages';
import { createAuthRouter } from './auth';
import { createPremiumRouter } from './premium';
import { createStorageRouter } from './storage';
import { ActivitiesController } from '../controllers/activitiesController';
import { FavoritesController } from '../controllers/favoritesController';
import { ReviewsController } from '../controllers/reviewsController';
import { QuizController } from '../controllers/quizController';
import { MysteryController } from '../controllers/mysteryController';
import { PackagesController } from '../controllers/packagesController';
import { AuthController } from '../controllers/authController';
import { PremiumController } from '../controllers/premiumController';
import { StorageController } from '../controllers/storageController';

export type Controllers = {
  activities: ActivitiesController;
  favorites: FavoritesController;
  reviews: ReviewsController;
  quiz: QuizController;
  mystery: MysteryController;
  packages: PackagesController;
  auth: AuthController;
  premium: PremiumController;
  storage: StorageController;
};

export const createApiRouter = (controllers: Controllers) => {
  const router = Router();
  router.use('/activities', createActivitiesRouter(controllers.activities));
  router.use('/activities/:activityId/reviews', createReviewsRouter(controllers.reviews));
  router.use('/favorites', createFavoritesRouter(controllers.favorites));
  router.use('/quiz', createQuizRouter(controllers.quiz));
  router.use('/mystery', createMysteryRouter(controllers.mystery));
  router.use('/packages', createPackagesRouter(controllers.packages));
  router.use('/premium', createPremiumRouter(controllers.premium));
  router.use('/storage', createStorageRouter(controllers.storage));
  router.use('/auth', createAuthRouter(controllers.auth));
  return router;
};
