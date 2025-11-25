import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import passport from 'passport';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { configurePassport } from './integrations/passport';
import { db } from './config/db';
import { UsersRepository } from './repositories/usersRepository';
import { UserService } from './services/userService';
import { ActivityRepository } from './repositories/activityRepository';
import { ActivityService } from './services/activityService';
import { ActivitiesController } from './controllers/activitiesController';
import { FavoritesRepository } from './repositories/favoritesRepository';
import { FavoritesService } from './services/favoritesService';
import { FavoritesController } from './controllers/favoritesController';
import { ReviewsRepository } from './repositories/reviewsRepository';
import { ReviewsService } from './services/reviewsService';
import { ReviewsController } from './controllers/reviewsController';
import { QuizService } from './services/quizService';
import { QuizController } from './controllers/quizController';
import { MysteryDateService } from './services/mysteryDateService';
import { MysteryController } from './controllers/mysteryController';
import { PackageService } from './services/packageService';
import { PremiumService } from './services/premiumService';
import { PremiumController } from './controllers/premiumController';
import { PackagesRepository } from './repositories/packagesRepository';
import { PackagesController } from './controllers/packagesController';
import { AuthController } from './controllers/authController';
import { StorageService } from './services/storageService';
import { StorageController } from './controllers/storageController';
import { createApiRouter } from './routes';
import { createHealthRouter } from './routes/health';
const PgSession = connectPgSimple(session);

export const buildApp = () => {
  const app = express();

  app.use(
    cors({
      origin: env.APP_BASE_URL,
      credentials: true,
    }),
  );
  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  const sessionStore = new PgSession({
    conString: env.DATABASE_URL,
    createTableIfMissing: true,
  });

  app.use(
    session({
      store: sessionStore,
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: env.NODE_ENV === 'production',
        httpOnly: true,
        sameSite: 'lax',
      },
    }),
  );

  const usersRepository = new UsersRepository(db);
  const userService = new UserService(usersRepository);
  configurePassport(userService);

  app.use(passport.initialize());
  app.use(passport.session());

  const activityRepository = new ActivityRepository(db);
  const favoritesRepository = new FavoritesRepository(db);
  const reviewsRepository = new ReviewsRepository(db);
  const packagesRepository = new PackagesRepository(db);

  const activityService = new ActivityService(activityRepository);
  const favoritesService = new FavoritesService(
    favoritesRepository,
    activityRepository,
    userService,
  );
  const reviewsService = new ReviewsService(reviewsRepository, activityRepository, userService);
  const quizService = new QuizService(userService, activityService);
  const mysteryService = new MysteryDateService();
  const packagesService = new PackageService(packagesRepository);
  const premiumService = new PremiumService();
  const storageService = new StorageService();

  const controllers = {
    activities: new ActivitiesController(activityService),
    favorites: new FavoritesController(favoritesService),
    reviews: new ReviewsController(reviewsService),
    quiz: new QuizController(quizService),
    mystery: new MysteryController(mysteryService),
    packages: new PackagesController(packagesService),
    auth: new AuthController(),
    premium: new PremiumController(premiumService),
    storage: new StorageController(storageService),
  };

  app.use('/health', createHealthRouter());
  app.use('/api', createApiRouter(controllers));

  app.use(errorHandler);

  return app;
};
