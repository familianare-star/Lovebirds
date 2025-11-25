import passport from 'passport';
import type { Profile } from 'passport';
import { Strategy as OpenIDConnectStrategy } from 'passport-openidconnect';
import type { VerifyCallback } from 'passport-openidconnect';
import { env } from '../config/env';
import { UserService } from '../services/userService';

export const configurePassport = (userService: UserService) => {
  passport.use(
    new OpenIDConnectStrategy(
      {
        issuer: env.OIDC_ISSUER,
        authorizationURL: env.OIDC_AUTHORIZATION_URL,
        tokenURL: env.OIDC_TOKEN_URL,
        userInfoURL: env.OIDC_USERINFO_URL,
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.OIDC_CALLBACK_URL,
        scope: ['openid', 'profile', 'email'],
      },
      async (_issuer: string, profile: Profile, done: VerifyCallback) => {
        try {
          const email = profile?.emails?.[0]?.value;
          if (!email) {
            return done(new Error('Email is required'), undefined);
          }
          const user = await userService.getOrCreateByEmail({
            email,
            name: profile.displayName ?? profile.name?.givenName,
            avatarUrl: profile.photos?.[0]?.value,
          });
          done(null, {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            isPremium: user.isPremium,
          });
        } catch (error) {
          done(error as Error);
        }
      },
    ),
  );

  passport.serializeUser((user, done) => {
    done(null, user);
  });

  passport.deserializeUser((obj, done) => {
    done(null, obj as Express.User);
  });

  return passport;
};
