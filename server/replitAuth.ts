// From javascript_log_in_with_replit blueprint
import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

const getOidcConfig = memoize(
  async () => {
    return await client.discovery(
      new URL(process.env.ISSUER_URL ?? "https://replit.com/oidc"),
      process.env.REPL_ID!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  // Get cookie domain for production custom domain
  // ONLY set cookie domain in production to avoid playwright/testing issues in dev
  let cookieDomain: string | undefined = undefined;
  if (process.env.NODE_ENV === 'production' && process.env.PUBLIC_BASE_URL) {
    try {
      const url = new URL(process.env.PUBLIC_BASE_URL);
      cookieDomain = url.hostname; // e.g., "lovebirds.agency"
    } catch (e) {
      console.error('Invalid PUBLIC_BASE_URL:', e);
    }
  }
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    proxy: true, // Required for Replit's TLS proxy to properly handle secure cookies
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production', // HTTPS in production, HTTP allowed in development
      sameSite: 'lax', // Allow cookies during OAuth redirects while maintaining CSRF protection
      maxAge: sessionTtl,
      domain: cookieDomain, // Set to custom domain in production for OAuth to work
    },
  });
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(
  claims: any,
) {
  const userData: any = {
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["first_name"],
    lastName: claims["last_name"],
    profileImageUrl: claims["profile_image_url"],
  };
  
  // Auto-grant admin access to primary admin email
  if (claims["email"] === "familianare@gmail.com") {
    userData.isAdmin = true;
  }
  
  // Only set isBusiness to true from claims, never to false
  // This preserves manually set business/partner flags in our database
  if (claims["is_business"] === true) {
    userData.isBusiness = true;
  }
  
  await storage.upsertUser(userData);
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", true); // Trust all proxies in Replit's chain
  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  // Get the public base URL for callback configuration
  // This ensures the callback URL matches the domain users access the site from
  const getPublicDomain = (requestHostname: string): string => {
    // Use explicit PUBLIC_BASE_URL if set (for production custom domains)
    if (process.env.PUBLIC_BASE_URL) {
      return process.env.PUBLIC_BASE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '');
    }
    // Fall back to request hostname for development/preview environments
    return requestHostname;
  };

  // Keep track of registered strategies
  const registeredStrategies = new Set<string>();

  // Helper function to ensure strategy exists for a domain
  const ensureStrategy = (domain: string) => {
    const strategyName = `replitauth:${domain}`;
    if (!registeredStrategies.has(strategyName)) {
      const strategy = new Strategy(
        {
          name: strategyName,
          config,
          scope: "openid email profile offline_access",
          callbackURL: `https://${domain}/api/callback`,
        },
        verify,
      );
      passport.use(strategy);
      registeredStrategies.add(strategyName);
    }
  };

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/login", (req, res, next) => {
    const publicDomain = getPublicDomain(req.hostname);
    ensureStrategy(publicDomain);
    
    // Handle returnTo parameter for post-login redirect
    const returnTo = req.query.returnTo as string;
    if (returnTo) {
      // Validate: must be internal path (starts with /) and no protocol/domain
      if (returnTo.startsWith('/') && !returnTo.includes('://') && !returnTo.includes('//')) {
        (req.session as any).returnTo = returnTo;
      }
    }
    
    passport.authenticate(`replitauth:${publicDomain}`, {
      prompt: "login consent",
      scope: ["openid", "email", "profile", "offline_access"],
    })(req, res, next);
  });

  app.get("/api/callback", (req, res, next) => {
    const publicDomain = getPublicDomain(req.hostname);
    ensureStrategy(publicDomain);
    passport.authenticate(`replitauth:${publicDomain}`, {
      failureRedirect: "/api/login",
    })((req as any), res, async (err?: any) => {
      if (err) {
        console.error('[CALLBACK] Auth error:', err);
        return next(err);
      }
      console.log('[CALLBACK] Success - Session:', {
        sessionID: req.sessionID,
        isAuthenticated: req.isAuthenticated(),
        hasUser: !!req.user,
      });
      console.log('[CALLBACK] Response headers:', res.getHeaders());
      
      // COMPREHENSIVE LOGGING FOR DEBUGGING PARTNER REDIRECT
      console.log('[CALLBACK] User object:', JSON.stringify(req.user, null, 2));
      
      // Check if user has a returnTo path in session
      const returnTo = (req.session as any).returnTo;
      console.log('[CALLBACK] returnTo from session:', returnTo);
      if (returnTo) {
        delete (req.session as any).returnTo;
        console.log('[CALLBACK] Redirecting to returnTo:', returnTo);
        return res.redirect(returnTo);
      }
      
      // Check if user is a business/partner
      if (req.user) {
        const userClaims = (req.user as any).claims;
        console.log('[CALLBACK] User claims:', JSON.stringify(userClaims, null, 2));
        console.log('[CALLBACK] User claims.sub:', userClaims?.sub);
        
        if (userClaims?.sub) {
          const dbUser = await storage.getUser(userClaims.sub);
          console.log('[CALLBACK] Database user:', JSON.stringify(dbUser, null, 2));
          console.log('[CALLBACK] dbUser.isBusiness:', dbUser?.isBusiness);
          
          if (dbUser?.isBusiness) {
            console.log('[CALLBACK] ✅ PARTNER DETECTED - Redirecting to /partner-dashboard');
            return res.redirect('/partner-dashboard');
          } else {
            console.log('[CALLBACK] ❌ NOT A PARTNER - isBusiness is false or missing');
          }
        } else {
          console.log('[CALLBACK] ❌ NO USER SUB - Cannot check database');
        }
      } else {
        console.log('[CALLBACK] ❌ NO REQ.USER - Authentication failed silently');
      }
      
      // Default redirect for regular users
      console.log('[CALLBACK] Redirecting to default landing page: /');
      res.redirect('/');
    });
  });

  app.get("/api/logout", (req, res) => {
    const publicDomain = getPublicDomain(req.hostname);
    req.logout(() => {
      res.redirect(
        client.buildEndSessionUrl(config, {
          client_id: process.env.REPL_ID!,
          post_logout_redirect_uri: `${req.protocol}://${publicDomain}`,
        }).href
      );
    });
  });

  // DEV MODE ONLY: Bypass authentication for testing
  // SECURITY: These endpoints are ONLY enabled in development mode
  if (process.env.NODE_ENV === 'development') {
    app.get("/api/dev-login-partner", async (req, res) => {
      try {
        // Get the partner user from database
        const partnerUser = await storage.getUserByEmail('connect@repliteam.com');
        
        if (!partnerUser) {
          return res.status(404).json({ message: "Partner user not found. Please ensure the test account exists." });
        }

        console.log('[DEV LOGIN] Partner user found:', partnerUser.id, partnerUser.email, 'isBusiness:', partnerUser.isBusiness);

        // Create a mock session
        const mockUser = {
          claims: {
            sub: partnerUser.id,
            email: partnerUser.email,
            first_name: partnerUser.firstName,
            last_name: partnerUser.lastName,
            exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
          },
          access_token: 'dev-mode-token',
          refresh_token: 'dev-mode-refresh',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
        };

        // Log the user in via passport
        req.login(mockUser, (err) => {
          if (err) {
            console.error('[DEV LOGIN] Login failed:', err);
            return res.status(500).json({ message: "Failed to create dev session" });
          }
          // Save session before redirecting to ensure cookie is set
          req.session.save((saveErr) => {
            if (saveErr) {
              console.error('[DEV LOGIN] Session save failed:', saveErr);
              return res.status(500).json({ message: "Failed to save dev session" });
            }
            console.log('[DEV LOGIN] Success! Session saved. Redirecting to /partner-dashboard');
            res.redirect('/partner-dashboard');
          });
        });
      } catch (error) {
        console.error("Dev login error:", error);
        res.status(500).json({ message: "Dev login failed" });
      }
    });

    app.get("/api/dev-login-admin", async (req, res) => {
      try {
        console.log('[DEV LOGIN ADMIN] Starting admin dev login');
        
        // Get the admin user from database
        const adminUser = await storage.getUserByEmail('familianare@gmail.com');
        
        if (!adminUser) {
          console.error('[DEV LOGIN ADMIN] Admin user not found in database');
          return res.status(404).json({ message: "Admin user not found. Please ensure the test account exists." });
        }

        console.log('[DEV LOGIN ADMIN] Admin user found:', {
          id: adminUser.id,
          email: adminUser.email,
          isAdmin: adminUser.isAdmin,
        });

        // Create a mock session
        const mockUser = {
          claims: {
            sub: adminUser.id,
            email: adminUser.email,
            first_name: adminUser.firstName,
            last_name: adminUser.lastName,
            exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
          },
          access_token: 'dev-mode-token',
          refresh_token: 'dev-mode-refresh',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
        };

        // Log the user in via passport
        req.login(mockUser, (err) => {
          if (err) {
            console.error('[DEV LOGIN ADMIN] Login failed:', err);
            return res.status(500).json({ message: "Failed to create dev session" });
          }
          // Save session before redirecting to ensure cookie is set
          req.session.save((saveErr) => {
            if (saveErr) {
              console.error('[DEV LOGIN ADMIN] Session save failed:', saveErr);
              return res.status(500).json({ message: "Failed to save dev session" });
            }
            console.log('[DEV LOGIN ADMIN] ✅ Success! Session saved. Redirecting to /admin');
            res.redirect('/admin');
          });
        });
      } catch (error) {
        console.error("[DEV LOGIN ADMIN] Error:", error);
        res.status(500).json({ message: "Dev login failed" });
      }
    });
  } else {
    // In production, return 404 for dev endpoints
    app.get("/api/dev-login-partner", (req, res) => {
      res.status(404).json({ message: "Not found" });
    });
    app.get("/api/dev-login-admin", (req, res) => {
      res.status(404).json({ message: "Not found" });
    });
  }
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  console.log('[Auth Check]', {
    path: req.path,
    isAuthenticated: req.isAuthenticated(),
    hasUser: !!user,
    hasExpiresAt: !!user?.expires_at,
    hasSession: !!req.session,
    sessionID: req.sessionID,
    hasCookie: !!req.headers.cookie
  });

  if (!req.isAuthenticated() || !user?.expires_at) {
    console.log('[Auth Check] FAILED - Returning 401');
    return res.status(401).json({ message: "Unauthorized" });
  }

  const now = Math.floor(Date.now() / 1000);
  const tokenValid = now <= user.expires_at;
  
  if (!tokenValid) {
    const refreshToken = user.refresh_token;
    if (!refreshToken) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    try {
      const config = await getOidcConfig();
      const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
      updateUserSession(user, tokenResponse);
    } catch (error) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }
  }

  if (user.claims?.sub) {
    const dbUser = await storage.getUser(user.claims.sub);
    if (dbUser) {
      if (!dbUser.isActive) {
        console.log('[Auth Check] FAILED - User account is deactivated');
        req.logout((err) => {
          if (err) console.error('Logout error:', err);
        });
        return res.status(403).json({ message: "Account deactivated. Please contact support." });
      }
      if (dbUser.suspendedAt) {
        console.log('[Auth Check] FAILED - User account is suspended');
        req.logout((err) => {
          if (err) console.error('Logout error:', err);
        });
        return res.status(403).json({ message: "Account suspended. Please contact support." });
      }
    }
  }

  return next();
};

export const isAdmin: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.claims?.sub) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const dbUser = await storage.getUser(user.claims.sub);
  if (!dbUser || !dbUser.isAdmin) {
    return res.status(403).json({ message: "Forbidden: Admin access required" });
  }

  return next();
};

export const isBusiness: RequestHandler = async (req, res, next) => {
  const user = req.user as any;

  if (!req.isAuthenticated() || !user.claims?.sub) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const dbUser = await storage.getUser(user.claims.sub);
  if (!dbUser || !dbUser.isBusiness) {
    return res.status(403).json({ message: "Forbidden: Business access required" });
  }

  return next();
};
