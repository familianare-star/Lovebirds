# Authentication Migration Guide

This guide covers migrating from Replit Auth to production-ready authentication providers.

## Current State

The app uses **Replit Auth** (OpenID Connect), which only works on Replit infrastructure. To run locally or deploy elsewhere, you need to replace it.

Files affected:
- `server/auth.ts` - Authentication strategy
- `server/routes.ts` - Auth endpoints
- `client/src/lib/auth.ts` - Client-side auth utilities

---

## Option 1: Clerk (Recommended) ⭐

**Why Clerk**: Easiest migration, built-in UI components, excellent DX.

### Setup Steps

1. **Create Clerk Account**
   - Go to [clerk.com](https://clerk.com)
   - Create new application
   - Copy API keys

2. **Install Clerk**
```bash
npm install @clerk/clerk-sdk-node @clerk/clerk-react
```

3. **Add Environment Variables**
```bash
# .env
CLERK_SECRET_KEY=sk_test_...
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

4. **Update Backend** (`server/auth.ts`)

Replace current auth setup with:

```typescript
import { ClerkExpressWithAuth } from '@clerk/clerk-sdk-node';

// Middleware to verify Clerk session
export const requireAuth = ClerkExpressWithAuth({
  secretKey: process.env.CLERK_SECRET_KEY
});

// Get user from Clerk session
export function getUserFromClerk(req: any) {
  const userId = req.auth.userId;
  if (!userId) return null;
  
  // You can get full user data from Clerk API if needed
  return {
    id: userId,
    email: req.auth.sessionClaims?.email,
    name: req.auth.sessionClaims?.name,
  };
}
```

5. **Update Routes** (`server/routes.ts`)

Replace Replit Auth endpoints:

```typescript
// Remove these Replit Auth routes:
// router.get("/api/auth/login", ...)
// router.get("/api/auth/callback", ...)
// router.post("/api/auth/logout", ...)

// Add Clerk user endpoint
router.get("/api/user", requireAuth, async (req, res) => {
  const clerkUserId = req.auth.userId;
  if (!clerkUserId) {
    return res.status(401).send("Not authenticated");
  }

  // Check if user exists in our database
  let user = await storage.getUserByClerkId(clerkUserId);
  
  // Create user if first time
  if (!user) {
    user = await storage.createUser({
      clerkId: clerkUserId,
      email: req.auth.sessionClaims?.email || '',
      name: req.auth.sessionClaims?.name || '',
      role: 'user',
    });
  }

  res.json(user);
});
```

6. **Update Database Schema** (`shared/schema.ts`)

Add `clerkId` to users table:

```typescript
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  clerkId: varchar("clerk_id", { length: 255 }).unique().notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }),
  role: varchar("role", { length: 50 }).notNull().default("user"),
  // ... rest of fields
});
```

7. **Update Storage Interface** (`server/storage.ts`)

```typescript
interface IStorage {
  // Add these methods
  getUserByClerkId(clerkId: string): Promise<User | null>;
  createUser(data: { clerkId: string; email: string; name: string; role: string }): Promise<User>;
  // ... rest of methods
}

// In DbStorage class
async getUserByClerkId(clerkId: string) {
  const result = await this.db
    .select()
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1);
  return result[0] || null;
}
```

8. **Update Frontend** (`client/src/App.tsx`)

```typescript
import { ClerkProvider, SignedIn, SignedOut, RedirectToSignIn } from '@clerk/clerk-react';

export default function App() {
  return (
    <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <SignedIn>
            {/* Your app content */}
            <Router />
          </SignedIn>
          <SignedOut>
            <RedirectToSignIn />
          </SignedOut>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}
```

9. **Add Auth Components**

Create `client/src/components/auth-button.tsx`:

```typescript
import { UserButton } from '@clerk/clerk-react';

export function AuthButton() {
  return <UserButton afterSignOutUrl="/" />;
}
```

10. **Sync Database Schema**
```bash
npm run db:push
```

### Cost
- Free tier: 10,000 MAU (Monthly Active Users)
- Pro: $25/month for 1,000 MAU
- Perfect for startups

---

## Option 2: Auth0

**Why Auth0**: Enterprise-grade, flexible, powerful.

### Setup Steps

1. **Create Auth0 Account**
   - Go to [auth0.com](https://auth0.com)
   - Create new application (Regular Web Application)
   - Copy credentials

2. **Install Auth0**
```bash
npm install express-openid-connect
```

3. **Add Environment Variables**
```bash
# .env
AUTH0_SECRET=long-random-string
AUTH0_BASE_URL=http://localhost:5000
AUTH0_CLIENT_ID=your-client-id
AUTH0_CLIENT_SECRET=your-client-secret
AUTH0_ISSUER_BASE_URL=https://your-tenant.auth0.com
```

4. **Update Backend** (`server/auth.ts`)

```typescript
import { auth, requiresAuth } from 'express-openid-connect';

export function setupAuth(app: Express) {
  const config = {
    authRequired: false,
    auth0Logout: true,
    secret: process.env.AUTH0_SECRET,
    baseURL: process.env.AUTH0_BASE_URL,
    clientID: process.env.AUTH0_CLIENT_ID,
    clientSecret: process.env.AUTH0_CLIENT_SECRET,
    issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL,
  };

  app.use(auth(config));
}

export const requireAuth = requiresAuth();
```

5. **Update Routes** (`server/routes.ts`)

```typescript
// Auth0 automatically provides these routes:
// GET /login - Login page
// GET /logout - Logout
// GET /callback - OAuth callback

// Add user endpoint
router.get("/api/user", requireAuth, async (req, res) => {
  const auth0Id = req.oidc.user?.sub;
  if (!auth0Id) {
    return res.status(401).send("Not authenticated");
  }

  let user = await storage.getUserByAuth0Id(auth0Id);
  
  if (!user) {
    user = await storage.createUser({
      auth0Id,
      email: req.oidc.user?.email || '',
      name: req.oidc.user?.name || '',
      role: 'user',
    });
  }

  res.json(user);
});
```

6. **Update Database Schema**

Add `auth0Id` to users table (similar to Clerk example above).

7. **Update Frontend**

Auth0 works with standard OAuth redirects - no special React components needed:

```typescript
// Login button
<Button onClick={() => window.location.href = '/login'}>
  Sign In
</Button>

// Logout button
<Button onClick={() => window.location.href = '/logout'}>
  Sign Out
</Button>

// Get user
const { data: user } = useQuery({
  queryKey: ['/api/user']
});
```

### Cost
- Free tier: 7,500 MAU
- Essentials: $35/month for 500 MAU
- Good for enterprise needs

---

## Option 3: Google OAuth (Passport.js)

**Why Passport**: Most control, no external service costs.

### Setup Steps

1. **Create Google OAuth App**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create OAuth 2.0 credentials
   - Add authorized redirect URI: `http://localhost:5000/api/auth/google/callback`

2. **Install Passport**
```bash
npm install passport passport-google-oauth20 @types/passport-google-oauth20
```

3. **Add Environment Variables**
```bash
# .env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
SESSION_SECRET=long-random-string
```

4. **Update Backend** (`server/auth.ts`)

```typescript
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';

export function setupAuth(app: Express, storage: IStorage) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        callbackURL: '/api/auth/google/callback',
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          let user = await storage.getUserByGoogleId(profile.id);
          
          if (!user) {
            user = await storage.createUser({
              googleId: profile.id,
              email: profile.emails?.[0]?.value || '',
              name: profile.displayName || '',
              role: 'user',
            });
          }
          
          done(null, user);
        } catch (error) {
          done(error);
        }
      }
    )
  );

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  app.use(passport.initialize());
  app.use(passport.session());
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).send("Not authenticated");
};
```

5. **Update Routes** (`server/routes.ts`)

```typescript
// Google OAuth routes
router.get(
  '/api/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get(
  '/api/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    res.redirect('/');
  }
);

router.post('/api/auth/logout', (req, res) => {
  req.logout(() => {
    res.sendStatus(200);
  });
});

router.get('/api/user', requireAuth, (req, res) => {
  res.json(req.user);
});
```

6. **Update Database Schema**

Add `googleId` to users table.

7. **Update Frontend**

```typescript
// Login button
<Button onClick={() => window.location.href = '/api/auth/google'}>
  Sign in with Google
</Button>

// Logout button
<Button onClick={async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.reload();
}}>
  Sign Out
</Button>
```

### Cost
- Free (Google OAuth is free)
- Only hosting costs

---

## Comparison

| Feature | Clerk | Auth0 | Passport (Google) |
|---------|-------|-------|-------------------|
| **Setup Time** | 30 min | 1 hour | 2 hours |
| **UI Components** | ✅ Included | ✅ Included | ❌ Build yourself |
| **Social Login** | ✅ Many | ✅ Many | ⚠️ Manual each |
| **MFA** | ✅ Built-in | ✅ Built-in | ❌ Manual |
| **User Management** | ✅ Dashboard | ✅ Dashboard | ❌ Build yourself |
| **Free Tier** | 10K MAU | 7.5K MAU | Unlimited |
| **Monthly Cost** | $25+ | $35+ | $0 |
| **Best For** | Startups | Enterprise | Tight budgets |

---

## Migration Checklist

- [ ] Choose auth provider (Clerk/Auth0/Passport)
- [ ] Create account and get credentials
- [ ] Install dependencies
- [ ] Update environment variables
- [ ] Modify `server/auth.ts`
- [ ] Update `server/routes.ts`
- [ ] Add auth field to users table (`clerkId`/`auth0Id`/`googleId`)
- [ ] Update storage interface
- [ ] Run `npm run db:push`
- [ ] Update frontend auth UI
- [ ] Test login/logout flow
- [ ] Test protected routes
- [ ] Test user creation
- [ ] Test admin role enforcement
- [ ] Deploy and configure production URLs

---

## Testing

After migration, verify:

1. **Login Flow**
   ```bash
   # Navigate to app
   # Click "Sign In"
   # Verify redirect to auth provider
   # Complete authentication
   # Verify redirect back to app
   # Check user data appears
   ```

2. **Protected Routes**
   ```bash
   # Try accessing /admin without login
   # Should redirect to login
   # Login as admin user
   # Should access /admin successfully
   ```

3. **Logout**
   ```bash
   # Click logout
   # Verify session cleared
   # Try accessing protected route
   # Should redirect to login
   ```

4. **User Persistence**
   ```bash
   # Login
   # Check database for user record
   # Logout and login again
   # Should use existing user record (not create duplicate)
   ```

---

## Rollback Plan

If migration fails, you can temporarily:

1. **Keep Replit Auth** for Replit deployments
2. **Add conditional auth** based on environment

```typescript
// server/auth.ts
if (process.env.REPLIT === 'true') {
  // Use Replit Auth
  setupReplitAuth(app);
} else {
  // Use Clerk/Auth0/Passport
  setupNewAuth(app);
}
```

This allows gradual migration without breaking production.

---

## Support

- **Clerk**: [clerk.com/docs](https://clerk.com/docs) | Discord
- **Auth0**: [auth0.com/docs](https://auth0.com/docs) | Community Forum
- **Passport**: [passportjs.org](http://www.passportjs.org) | GitHub Issues

For urgent issues, all providers offer paid support plans.
