# Lovebirds App

## Overview

Lovebirds is a web application for discovering and managing date night ideas. Users can browse curated date activities organized by categories (Romantic, Adventurous, Foodie, Cultural, Relaxing, Active), save favorites, and search for specific experiences. The app includes an admin dashboard for managing categories and activities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and development server.

**UI Component System**: shadcn/ui components built on Radix UI primitives, styled with Tailwind CSS. The design follows Material Design principles with Airbnb-inspired activity cards and a Linear-inspired admin interface.

**Design Tokens**: 
- Typography uses Inter for UI/body text and Playfair Display for romantic headings
- Spacing follows Tailwind's system with standardized units (2, 4, 6, 8, 12)
- Responsive grid layouts with mobile-first approach
- Custom CSS variables for theming with light/dark mode support

**Routing**: Client-side routing using `wouter` library with protected routes that redirect unauthenticated users.

**State Management**: 
- TanStack Query (React Query) for server state management, caching, and data fetching
- Local React state for UI interactions
- Custom hooks for authentication state (`useAuth`)

**Key Pages**:
- Landing page (unauthenticated users) with comprehensive SEO meta tags and Schema.org markup
- Home page with activity browsing, search, category pills, advanced filtering (price, time, duration), and location-based sorting (activities sorted by proximity when user grants location permission)
- Activity detail page with reviews, ratings, social sharing buttons, distance display, and TouristAttraction schema markup
- Favorites page
- Packages page for viewing and purchasing premium activity packages
- Checkout page with Stripe payment integration
- Suggestions page for users to submit date night ideas and feedback
- Partners page (/partners) - public landing page for business partnership inquiries with contact form
- Blog page (/blog) - SEO-optimized blog section with date night tips and ideas
- Quiz page (/quiz) - 5-question personalized date night recommendation flow with dynamic scoring
- Digital business card (/card) - shareable contact card for founder with vCard download
- Admin dashboard for CRUD operations with filter metadata management, latitude/longitude coordinate entry, user suggestion moderation, and members section

### Backend Architecture

**Server Framework**: Express.js with TypeScript running on Node.js.

**API Design**: RESTful API endpoints under `/api/*` namespace:
- Authentication endpoints (`/api/auth/user`, `/api/login`)
- Resource endpoints for categories, activities, favorites, and reviews
- Review endpoints with average rating calculation and user ownership validation
- Package endpoints for viewing and purchasing premium packages
- Payment endpoints using Stripe for secure payment processing
- Suggestion endpoints for users to submit date night ideas (`/api/suggestions`)
- Admin-only endpoints protected by middleware for managing packages, activities, and user suggestions (`/api/admin/*`)

**Authentication & Authorization**:
- Replit Auth integration using OpenID Connect (OIDC)
- Passport.js strategy for authentication flow
- Session-based authentication with PostgreSQL session store
- Role-based access control with `isAdmin` middleware for admin routes
- User profile stored with first name, last name, email, and profile image

**Middleware Stack**:
- JSON body parsing with raw body capture
- URL-encoded form parsing
- Request/response logging for API routes
- Authentication middleware for protected routes
- Admin authorization middleware

### Data Storage

**Database**: PostgreSQL (via Neon serverless) with WebSocket connections.

**ORM**: Drizzle ORM for type-safe database operations and schema management.

**Schema Design**:
- `sessions` table: Express session storage (required for Replit Auth)
- `users` table: User profiles with admin flag
- `categories` table: Date night activity categories with name, description, and icon
- `activities` table: Individual date ideas with title, description, location, latitude, longitude (for proximity sorting), legacy single imageUrl (deprecated), imageUrls array (up to 7 images), category relationship, and filtering metadata (priceRange, timeOfDay, duration)
- `favorites` table: Many-to-many relationship between users and activities
- `reviews` table: User reviews with star ratings (1-5), optional comments, timestamps, and relations to users and activities
- `packages` table: Premium activity packages for purchase with name, description, price (in cents), image URL, included activity IDs array, and active status
- `purchases` table: User purchase records tracking package purchases with Stripe payment intent ID, amount paid, and status (pending, completed, failed)
- `suggestions` table: User-submitted date night ideas with title, description, location, category, status (pending, approved, rejected), and user relationship for admin moderation

**Data Access Pattern**: Repository pattern implemented via `IStorage` interface with `DatabaseStorage` class handling all database operations. This abstraction allows for potential alternative storage implementations.

**Query Optimization**: Drizzle ORM provides type-safe queries with support for joins, filters, and relations. Activities are fetched with their category information using relational queries.

### External Dependencies

**Authentication Service**: 
- Replit Auth (OpenID Connect provider)
- Required environment variables: `ISSUER_URL`, `REPL_ID`, `SESSION_SECRET`

**Database Service**:
- Neon Serverless PostgreSQL
- Required environment variable: `DATABASE_URL`
- Connection pooling via `@neondatabase/serverless`

**Payment Service**:
- Stripe payment gateway integration for secure payment processing
- Required environment variables: `STRIPE_SECRET_KEY` (backend), `VITE_STRIPE_PUBLIC_KEY` (frontend)
- Payment flow: Create payment intent → Stripe checkout → Purchase record created
- Supports one-time payments for premium activity packages
- App functions without Stripe keys but payment features will be unavailable

**Analytics Service**:
- Google Analytics 4 integration for tracking user behavior and page views
- Optional environment variable: `VITE_GA_MEASUREMENT_ID` (frontend)
- Automatic page view tracking on route changes
- Custom event tracking capability (`trackEvent` function)
- App functions without GA key but analytics will be unavailable
- Setup instructions: Go to Google Analytics → Admin → Property → Data Streams → Web → Copy Measurement ID (starts with "G-")

**UI Component Libraries**:
- Radix UI primitives for accessible, unstyled components
- Tailwind CSS for utility-first styling
- Lucide React for icons
- React Icons for social media icons (fa6 family)
- Stripe Elements for secure payment forms (@stripe/react-stripe-js, @stripe/stripe-js)
- Date-fns for date formatting

**Development Tools**:
- Replit-specific Vite plugins for development (cartographer, dev banner, runtime error overlay)
- TypeScript for type safety across the stack
- Drizzle Kit for database migrations

**Build & Deployment**:
- Vite for frontend bundling and optimization
- esbuild for server-side bundling
- Production build outputs to `dist/` directory
- Static files served from `dist/public`

## Recent Changes

- **Gamification & Engagement System (October 2025)**: Comprehensive gamification features to increase user retention and engagement. Includes:
  - **Points System**: Users earn points for completing dates (50 pts base), with lifetime and available point tracking
  - **Streaks**: Weekly date streaks track consecutive weeks of date nights, motivating regular engagement
  - **Challenges**: Weekly challenges with specific goals (e.g., "Complete 3 romantic dates"), rewarding bonus points upon completion
  - **Achievement Badges**: Unlock badges by reaching milestones (First Date, Date Explorer, Romance Master, etc.)
  - **Completed Dates**: Users can track dates they've completed with photos, notes, and ratings
  - **Rewards Dashboard**: Central hub at /rewards displaying points, streaks, badges, challenges, and transaction history
  - Database tables: completedDates, challenges, userChallenges, badges, userBadges, userPoints, pointsTransactions, coupleStreaks

- **Itinerary Builder (October 2025)**: Multi-stop date planning system allowing users to create comprehensive date night itineraries:
  - Create itineraries with titles, descriptions, and multiple activity stops
  - Each stop includes activity reference, custom notes, start time, duration, and sort order
  - Public/private itinerary sharing options
  - Itinerary management at /itineraries with CRUD operations
  - Database tables: itineraries, itineraryStops (with activity relationships)

- **Premium Subscription System (October 2025)**: Stripe-powered subscription tier ($9.99/month) for premium features:
  - Free tier: Basic access to date ideas and favorites
  - Premium tier: Unlimited access, mystery dates, exclusive challenges, badge collection
  - Subscription management with Stripe Checkout integration
  - Auto-renewal and cancellation support
  - Premium-gated features throughout the app
  - Database table: subscriptions (with tier, status, Stripe customer/subscription tracking)

- **Referral Program (October 2025)**: User-driven growth through referral codes:
  - Unique referral codes generated per user (format: LOVE-XXXXXX)
  - Track referral status (pending, completed, expired)
  - Reward system integration (points awarded for successful referrals)
  - Database table: referrals (referrerId, referredUserId, status tracking)

- **Mystery Date Generator (October 2025)**: Premium feature for surprise date experiences:
  - AI-generated mystery dates based on user preferences (price range, occasion)
  - Scheduled reveal dates for maximum surprise factor
  - Integration with itinerary system for multi-stop mystery dates
  - Premium-only access to encourage subscription upgrades
  - Database table: mysteryDates (with itinerary relationship, reveal tracking)

- **Push Notifications System (October 2025)**: Engagement-driving notification system:
  - Challenge reminders (new weekly challenges available)
  - Streak notifications (maintaining and milestone achievements)
  - Badge unlock celebrations
  - Mystery date reveals
  - Comprehensive notification center with read/unread tracking
  - Database table: notifications (type, priority, read status)

- **Enhanced Navigation (October 2025)**: Updated header navigation with quick access to:
  - Rewards dashboard (Trophy icon)
  - Itinerary builder (Plans/MapPin icon)
  - Existing: Favorites, Packages, Suggest, Quiz, Profile

- **Progressive Web App (PWA) Support (October 2025)**: Full PWA implementation enabling users to install Lovebirds on their mobile devices like a native app. Includes manifest.json with app metadata, service worker for offline caching, and PWA meta tags. Features: standalone display mode, theme color (#FF6B9D), app shortcuts to key pages (Browse, Favorites, Quiz), and network-first caching strategy. Users can "Add to Home Screen" on mobile or install from browser on desktop.
- **Digital Business Card & Contact Integration (October 2025)**: Added shareable digital business card at /card route featuring founder Moe Dominguez's contact info (connect@lovebirds.agency), downloadable vCard, catchy tagline "Making every date night unforgettable", and links to main app and social media. Contact email also integrated into footer across all pages for easy support access.
- **Date Night Quiz (October 2025)**: Complete 5-question personalized recommendation system with dynamic scoring algorithm. Questions cover budget, duration, time of day, occasion, and category preferences, mapping directly to activity metadata. Scoring awards up to 100 points (budget 25pts, category 30pts, duration 20pts, time of day 15pts, occasion bonus 10pts). Results display ranked activities with match percentages and explanations. Includes prominent CTA on home page.
- **Database Seeding System (October 2025)**: Admin panel now includes one-click database seeding for production environments. Seed button appears automatically when database is empty (no categories or activities). POST /api/admin/seed-database endpoint populates database with 6 categories, 12 sample activities, and 4 market-researched partnership tiers ($99/mo Starter, $249/mo Growth, Custom Premium, Revenue Share model). Seeding is idempotent and safe for production use. Success message displays comprehensive statistics showing exactly what was created. Essential for quickly populating empty production databases after deployment.
- **SEO & Analytics Implementation (October 2025)**: Comprehensive SEO overhaul including:
  - Reusable SEO component for dynamic meta tags and Open Graph tags on all pages
  - Schema.org structured data (WebApplication, TouristAttraction, Blog, LocalBusiness) for rich search results
  - Google Analytics 4 integration with automatic page view tracking
  - Partners landing page (/partners) for business partnership inquiries
  - Blog section (/blog) with SEO-optimized content structure
  - All pages now have unique titles, descriptions, and social sharing metadata
- **Members CRM Feature (October 2025)**: Admin dashboard now includes Members section showing all users with aggregated statistics (favorites count, reviews count, suggestions count) using optimized scalar subqueries. Displays user profiles, admin badges, join dates, and activity metrics. Located at bottom of admin page.
- **Location-Based Filtering (October 2025)**: Automatic proximity-based activity sorting using browser geolocation API. Activities now include latitude/longitude coordinates stored in database. Home page automatically detects user location (with permission) and sorts activities by distance using Haversine formula. Distance displayed on activity cards (e.g., "2.5 km" or "500 m"). Admin form includes optional lat/lng fields for precise location entry. Handles edge cases including permission denial, zero-valued coordinates, and activities without coordinates.
- **Mobile Layout Improvement (October 2025)**: Updated activity grid from 3 columns to 2 columns on mobile devices for less crowded appearance and better usability.
- **Multi-Image Upload System (October 2025)**: Activities now support up to 7 images using Replit Object Storage. Admin interface includes drag-and-drop upload, image preview grid, individual image deletion, and reordering. Frontend displays image carousels on activity detail pages with navigation controls and thumbnail indicators. Home page shows first image with "+N more" badge for multi-image activities.
- **User Suggestions Feature (October 2025)**: Complete feedback system allowing users to submit date night ideas with title, description, location, and category. Admin dashboard now includes suggestion management with status updates (pending/approved/rejected) and deletion capability. User attribution tracked for all submissions.
- **Social Media Integration (October 2025)**: Added social footer with links to Facebook, Instagram, X (Twitter), Pinterest, and TikTok across all pages. Activity detail pages now include share buttons for Facebook, X, and Pinterest with native share API support.
- **Stripe Payment Gateway (Prior)**: Complete payment system with packages/purchases tables, Stripe SDK integration, browsing and checkout pages
- **Landing Page (Prior)**: Simplified design with centered logo