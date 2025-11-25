import { Router } from 'express';
import passport from 'passport';
import { AuthController } from '../controllers/authController';
import { env } from '../config/env';

export const createAuthRouter = (controller: AuthController) => {
  const router = Router();
  router.get('/me', controller.me);
  router.get(
    '/login',
    passport.authenticate('openidconnect', {
      scope: ['openid', 'profile', 'email'],
    }),
  );
  router.get(
    '/callback',
    passport.authenticate('openidconnect', {
      successRedirect: `${env.APP_BASE_URL}/app`,
      failureRedirect: `${env.APP_BASE_URL}/login?error=oidc`,
    }),
  );
  router.post('/logout', controller.logout);
  return router;
};
