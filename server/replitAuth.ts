// From javascript_log_in_with_replit blueprint
import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";

import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { generateAuthToken, verifyAuthToken, extractBearerToken } from "./auth-tokens";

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
  
  // Safari ITP compatibility: Use sameSite: 'lax' instead of 'none'
  // Safari blocks sameSite: 'none' as third-party tracking, but 'lax' allows top-level OAuth redirects
  // DO NOT set cookie domain - host-only cookies work best with Safari ITP
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    proxy: true, // Required for Replit's TLS proxy to properly handle secure cookies
    cookie: {
      httpOnly: true,
      secure: true, // Always use secure cookies (required for production HTTPS)
      sameSite: 'lax', // Safari ITP compatible - allows OAuth redirect while blocking third-party tracking
      maxAge: sessionTtl,
      // domain: undefined - Host-only cookies for Safari ITP compatibility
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
      console.log('[CALLBACK] Set-Cookie header:', res.getHeader('set-cookie'));
      
      // Generate JWT token for Safari fallback (when cookies are blocked by ITP)
      let authToken: string | null = null;
      if (req.user) {
        const userClaims = (req.user as any).claims;
        if (userClaims?.sub) {
          authToken = generateAuthToken({
            sub: userClaims.sub,
            email: userClaims.email,
            firstName: userClaims.first_name,
            lastName: userClaims.last_name,
          });
          console.log('[CALLBACK] Generated auth token for Safari fallback');
        }
      }
      
      // Helper function to add token to redirect URL
      const redirectWithToken = (path: string) => {
        if (authToken) {
          // Add token as hash fragment so it's not sent to server in subsequent requests
          return res.redirect(`${path}#auth_token=${authToken}`);
        }
        return res.redirect(path);
      };
      
      // Check if user has a returnTo path in session
      const returnTo = (req.session as any).returnTo;
      console.log('[CALLBACK] returnTo from session:', returnTo);
      if (returnTo) {
        delete (req.session as any).returnTo;
        console.log('[CALLBACK] Redirecting to returnTo:', returnTo);
        return redirectWithToken(returnTo);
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
            return redirectWithToken('/partner-dashboard');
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
      redirectWithToken('/');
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
  let userId: string | null = null;

  console.log('[Auth Check]', {
    path: req.path,
    isAuthenticated: req.isAuthenticated(),
    hasUser: !!user,
    hasExpiresAt: !!user?.expires_at,
    hasSession: !!req.session,
    sessionID: req.sessionID,
    hasCookie: !!req.headers.cookie,
    hasAuthHeader: !!req.headers.authorization
  });

  // Try cookie-based authentication first (standard flow)
  if (req.isAuthenticated() && user?.expires_at) {
    const now = Math.floor(Date.now() / 1000);
    const tokenValid = now <= user.expires_at;
    
    if (!tokenValid) {
      const refreshToken = user.refresh_token;
      if (!refreshToken) {
        // Fall through to try Bearer token
      } else {
        try {
          const config = await getOidcConfig();
          const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
          updateUserSession(user, tokenResponse);
          userId = user.claims?.sub;
        } catch (error) {
          // Fall through to try Bearer token
        }
      }
    } else {
      userId = user.claims?.sub;
    }
  }

  // Fallback: Try Bearer token authentication (Safari fallback when cookies blocked)
  if (!userId) {
    const bearerToken = extractBearerToken(req.headers.authorization);
    if (bearerToken) {
      console.log('[Auth Check] Trying Bearer token fallback (Safari mode)');
      const tokenPayload = verifyAuthToken(bearerToken);
      if (tokenPayload?.sub) {
        console.log('[Auth Check] Bearer token valid for user:', tokenPayload.sub);
        userId = tokenPayload.sub;
        
        // Store token user info in request for downstream middleware
        (req as any).tokenUser = tokenPayload;
      } else {
        console.log('[Auth Check] Bearer token invalid or expired');
      }
    }
  }

  // If still no valid authentication, reject
  if (!userId) {
    console.log('[Auth Check] FAILED - No valid cookie or Bearer token');
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Check user account status
  const dbUser = await storage.getUser(userId);
  if (dbUser) {
    if (!dbUser.isActive) {
      console.log('[Auth Check] FAILED - User account is deactivated');
      return res.status(403).json({ message: "Account deactivated. Please contact support." });
    }
    if (dbUser.suspendedAt) {
      console.log('[Auth Check] FAILED - User account is suspended');
      return res.status(403).json({ message: "Account suspended. Please contact support." });
    }
    
    // Attach user to request for downstream use
    (req as any).currentUser = dbUser;
  }

  return next();
};

export const isAdmin: RequestHandler = async (req, res, next) => {
  // Get user from either cookie session or token (set by isAuthenticated middleware)
  const dbUser = (req as any).currentUser;
  
  if (!dbUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!dbUser.isAdmin) {
    return res.status(403).json({ message: "Forbidden: Admin access required" });
  }

  return next();
};

export const isBusiness: RequestHandler = async (req, res, next) => {
  // Get user from either cookie session or token (set by isAuthenticated middleware)
  const dbUser = (req as any).currentUser;
  
  if (!dbUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!dbUser.isBusiness) {
    return res.status(403).json({ message: "Forbidden: Business access required" });
  }

  return next();
};
