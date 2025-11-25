## Lovebirds Platform Architecture

### High-Level Overview
- **Frontend (`apps/web`)**: Vite + React 18 + TypeScript with Tailwind, shadcn/ui, Wouter, TanStack Query, React Hook Form, and Zod. Communicates with backend via JSON APIs and websockets (future-ready).
- **Backend (`apps/api`)**: Express.js + TypeScript. Layered architecture with routes → controllers → services → repositories. Passport.js for OpenID Connect, Stripe/Resend/OpenAI/Google clients via dedicated provider modules. Drizzle ORM handles data access with PostgreSQL.
- **Shared Library (`packages/shared`)**: Contains `shared/schema.ts` (Drizzle schema + Zod schemas + enums/constants) and shared utilities/types used by both backend and frontend.

### Key Architectural Rules Mapping
1. **Thin Routes**: Express routes invoke controllers that only orchestrate request/response, delegating all business logic to services. Services validate inputs via Zod before calling repositories.
2. **Single Schema Source**: `packages/shared/src/schema.ts` exports Drizzle table definitions plus `createInsertSchema`/`createSelectSchema` Zod validators for every table. Frontend imports these for forms; backend reuses for validation.
3. **Repository Pattern**: `apps/api/src/repositories` defines interfaces extending a core `IStorage<T>` abstraction with CRUD signatures. Implementations rely on Drizzle queries. Enables swapping persistence for testing.
4. **Validation Flow**: Request DTOs defined beside controllers. Each controller composes relevant Zod schema from shared package, parses `req.body`/`req.query` before reaching services.
5. **Timestamps**: All Drizzle columns use `{ mode: 'string' }` to ensure ISO strings. Shared types reflect this for consistent serialization to the frontend.
6. **Env Management**: Backend uses `env.ts` that reads from `process.env` with Zod safety. Frontend uses `src/lib/env.ts` that reads from `import.meta.env.VITE_…`.

### Backend Module Layout
```
apps/api/src
├── app.ts                # Express app composition
├── server.ts             # HTTP server bootstrap
├── config/               # env, db, stripe, openai, storage clients
├── middleware/           # auth, error handler, request logger
├── routes/               # route registrations per domain
├── controllers/          # thin controllers per feature
├── services/             # business logic (activities, users, payments, etc.)
├── repositories/         # Drizzle-backed repositories implementing IStorage
├── jobs/                 # background ingestion, streak resets, etc.
├── integrations/         # Passport strategies, Stripe webhooks, AI utilities
└── utils/                # helper functions (Haversine, pagination, etc.)
```

### Frontend Module Layout
```
apps/web/src
├── main.tsx / App.tsx
├── lib/            # env, api client, query client, feature flags
├── components/     # shared UI (cards, badges, forms)
├── features/       # domain-driven slices (activities, auth, partners, etc.)
│   └── each feature holds routes, hooks, services, components
├── pages/          # route-level components (using Wouter)
├── providers/      # ThemeProvider, QueryClientProvider, AuthProvider
├── routes/         # route definitions + lazy chunks
├── styles/         # Tailwind/index.css theme tokens
└── assets/
```

### Cross-Cutting Concerns
- **Auth**: Passport.js with OpenID Connect strategy. Session storage via Redis (future). Frontend obtains session via `/api/auth/me`.
- **Payments**: Stripe + Connect. Service coordinates plan creation, checkout sessions, webhooks updating premium access and partner payouts.
- **Storage**: Google Cloud Storage provider implementing `IStorage` for binary uploads (avatars, activity images). Signed URLs returned to frontend.
- **AI**: Provider module wrapping OpenAI GPT-4o-mini for mystery date generation, moderation, and copy enhancement. Services call provider via typed functions.
- **Notifications**: Resend email service with template wrappers. Called from services (packages, partner verification, welcome).
- **Maps & Places**: Utility modules for OpenStreetMap Nominatim and Google Places ingestion pipeline. Jobs schedule crawls, queue promotions to admin review.

### Data Flow Example (Favorite Activity)
1. User taps heart button (`data-testid="favorite-toggle"`) → component mutates via TanStack Query.
2. Frontend hits `POST /api/favorites` with activityId; schema validated via shared Zod.
3. Controller calls `favoritesService.addFavorite(userId, activityId)`.
4. Service ensures activity exists, increments user points, persists via repository.
5. Repository uses Drizzle to insert into `favorites`.
6. Response returns updated favorite + optimistic UI resolves.

### Deployment Notes
- Services are stateless; suitable for containerized deployment. Static assets served by frontend host (Vercel/Netlify) with backend on Fly.io/Render.
- Background jobs orchestrated via `bullmq` + Redis (future). Currently stubbed with in-process schedulers.

This document will evolve as implementation progresses.
