# Lovebirds - Date Night Discovery Platform

A full-stack web application for discovering and managing date night activities with curated content, gamification, premium features, and a partner program.

## Tech Stack

### Frontend
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite
- **Routing**: Wouter
- **Styling**: Tailwind CSS + shadcn/ui
- **State Management**: TanStack Query v5
- **Forms**: React Hook Form + Zod validation

### Backend
- **Runtime**: Node.js 20
- **Framework**: Express.js + TypeScript
- **Database**: PostgreSQL (Neon)
- **ORM**: Drizzle ORM
- **Authentication**: OpenID Connect (needs migration for local dev)
- **Payments**: Stripe + Stripe Connect
- **Storage**: Google Cloud Storage
- **AI**: OpenAI GPT-4o-mini

## Features

### Core Features
- 🔍 **Activity Discovery**: Browse curated date activities by category
- 📍 **Location-Based Sorting**: Find activities near you
- ⭐ **Favorites & Reviews**: Save and rate activities
- 🎯 **Personalized Quiz**: Get tailored recommendations
- 📅 **Itinerary Builder**: Plan multi-stop date nights

### Premium Features (Stripe Integration)
- 💎 **Premium Subscription**: Unlock exclusive activities
- 🎲 **Mystery Date Generator**: AI-powered surprise dates
- 🎁 **Date Packages**: Curated multi-activity bundles with QR code redemption

### Gamification
- 🏆 **Points & Streaks**: Earn rewards for engagement
- 🎖️ **Achievement Badges**: Track milestones
- 🎯 **Challenges**: Complete themed activities

### Partner Program
- 👔 **3-Tier System**: Basic (free), Premium ($99/mo), Enterprise ($299/mo)
- 💳 **Revenue Sharing**: Automatic payment splitting via Stripe Connect
- ✅ **Business Verification**: Claim and verify your business
- 📊 **Partner Dashboard**: Analytics and activity management

### Admin Features
- 📊 **Content Management**: Full CRUD for activities, categories, packages
- 🔍 **Google Places Integration**: Batch import from 50 US cities
- 👥 **User Management**: CRM and moderation tools
- 💰 **Payout Management**: Track partner earnings
- 🤖 **AI Tools**: Content moderation, description enhancement, analytics

## Local Development Setup

### Prerequisites
- Node.js 20+
- PostgreSQL database
- Google Cloud Storage account (for images)
- Stripe account (for payments)
- OpenAI API key (for AI features)

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd lovebirds
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
```

Edit `.env` and fill in your credentials (see Environment Variables section below)

4. **Set up the database**
```bash
npm run db:push
```

5. **Start the development server**
```bash
npm run dev
```

The app will be available at `http://localhost:5000`

## Environment Variables

Create a `.env` file with the following:

```bash
# Database
DATABASE_URL=postgresql://user:password@host:port/database

# Session
SESSION_SECRET=your-random-secret-here
NODE_ENV=development

# Authentication (needs migration from Replit Auth)
# You'll need to set up Clerk, Auth0, or Google OAuth
ISSUER_URL=your-auth-provider-url
CLIENT_ID=your-client-id
CLIENT_SECRET=your-client-secret

# Stripe
STRIPE_SECRET_KEY=sk_test_...
VITE_STRIPE_PUBLIC_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# OpenAI
OPENAI_API_KEY=sk-...

# Google Cloud Storage
GCS_PROJECT_ID=your-project-id
GCS_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GCS_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n
GCS_BUCKET_NAME=your-bucket-name

# Email (Resend)
RESEND_API_KEY=re_...

# Google Places API
GOOGLE_PLACES_API_KEY=AIza...

# App URL
VITE_APP_URL=http://localhost:5000
```

## Database Schema

The database schema is defined in `shared/schema.ts` using Drizzle ORM. Key tables:

- `users` - User accounts and profiles
- `activities` - Date night activities
- `categories` - Activity categories
- `favorites` - User's saved activities
- `reviews` - Activity ratings and reviews
- `packages` - Premium date packages
- `partner_businesses` - Verified business partners
- `prospect_businesses` - Businesses pending verification
- `redemptions` - QR code/redemption tracking

### Running Migrations

```bash
# Push schema changes to database
npm run db:push

# Force push (if schema drift detected)
npm run db:push --force
```

## Project Structure

```
├── client/                 # Frontend React app
│   ├── src/
│   │   ├── components/    # React components
│   │   │   └── ui/       # shadcn components (don't modify)
│   │   ├── pages/        # Page components
│   │   ├── lib/          # Client utilities
│   │   └── App.tsx       # Router setup
│   └── index.html
├── server/                # Backend Express app
│   ├── services/         # Business logic layer
│   ├── config/           # Configuration files
│   ├── routes.ts         # API routes
│   ├── storage.ts        # Database interface
│   ├── auth.ts           # Authentication setup
│   └── index.ts          # Server entry point
├── shared/               # Shared types between frontend/backend
│   └── schema.ts         # Drizzle schema + Zod schemas
├── migrations/           # Database migrations
└── scripts/             # Utility scripts

```

## Available Scripts

```bash
npm run dev          # Start development server (backend + frontend)
npm run build        # Build for production
npm run start        # Start production server
npm run db:push      # Sync database schema
npm run db:studio    # Open Drizzle Studio
```

## Authentication Migration

The app currently uses Replit Auth (OpenID Connect), which only works on Replit. To run locally, you need to:

1. **Choose an auth provider**:
   - [Clerk](https://clerk.dev) (easiest)
   - [Auth0](https://auth0.com)
   - Google OAuth with Passport.js

2. **Update `server/auth.ts`**:
   - Replace Replit Auth strategy
   - Update session configuration
   - Modify user profile mapping

3. **Update environment variables**:
   - Add your auth provider credentials
   - Update callback URLs

## Deployment

### Railway (Recommended)

1. Connect your GitHub repository
2. Add PostgreSQL database
3. Set environment variables
4. Deploy automatically on push

### Render

1. Create new Web Service from GitHub
2. Add PostgreSQL database
3. Configure environment variables
4. Deploy

### Fly.io

1. Install flyctl: `brew install flyctl`
2. Create app: `fly launch`
3. Add PostgreSQL: `fly postgres create`
4. Set secrets: `fly secrets set KEY=value`
5. Deploy: `fly deploy`

## Google Places Integration

The admin panel includes batch ingestion from Google Places API:

1. Navigate to Admin → Google Places
2. Configure cities and search queries in `server/config/placesIngestion.ts`
3. Run batch search across 50 US cities, 6 categories
4. Review results (1,600+ activities)
5. Promote to live activities

**Features**:
- Automatic deduplication by website URL
- Creates prospect businesses for outreach
- Category-based fallback images
- Promotion lock system prevents duplicates

## Performance Optimizations

- **Database indexes**: 6 indexes on key query patterns (23x speedup)
- **Geocoding cache**: Memoized OpenStreetMap API calls
- **Image CDN**: Google Cloud Storage for fast delivery
- **Query optimization**: TanStack Query for client-side caching

## Contributing

1. Create a feature branch
2. Make your changes
3. Ensure tests pass
4. Submit a pull request

## License

Proprietary - All rights reserved

## Support

For questions or issues, contact: [your-email]

---

Built with ❤️ for couples everywhere
