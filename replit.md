# Lovebirds App

## Overview
Lovebirds is a web application designed for discovering and managing date night ideas. It offers curated, categorized activities, allows users to save favorites, and provides search functionalities. The application aims to enhance user engagement through gamification, personalized recommendations, and a premium subscription model. An administrative dashboard facilitates content and user management. The project's ambition is to become a leading platform for romantic and leisure activity discovery.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend utilizes React with TypeScript, Vite, and `shadcn/ui` components built on Radix UI, styled with Tailwind CSS. Design principles are inspired by Material Design, Airbnb, and Linear, using Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query. Features include activity browsing with filtering, location-based sorting, activity detail pages, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support.
- **Backend**: Express.js with TypeScript and Node.js, featuring a modular architecture with a service layer. RESTful APIs manage authentication, categories, activities, favorites, reviews, packages, payments, user suggestions, and AI functionalities.
- **Google Places Integration**: Real business photos fetched via Google Places API. Reusable `FetchPlacesPhotoButton` component with preview/confirm workflow. Backend endpoint `/api/admin/fetch-business-photo` handles API calls. Integrated into activity creation form (adds to imageUrls array), prospect business cards (updates single imageUrl), and public suggestion form (adds to single imageUrl field). Button conditionally renders when title and location/address fields are filled. All PATCH endpoints use Zod validation for data integrity. Comprehensive backend logging tracks imageUrls data flow through create/update operations.
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication, and role-based access control with automatic database migration for OAuth subject ID mismatches.
- **AI Features**: Integration with Replit AI (OpenAI GPT-4o-mini) for an AI Chatbot Assistant, Content Moderation, Analytics Insights, and Description Enhancement.
- **Gamification & Engagement**: Includes a points system, streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Allows users to create multi-stop date itineraries.
- **Premium Subscription**: A Stripe-powered tier unlocks exclusive features.
- **Referral Program**: Users earn rewards through unique referral codes.
- **Mystery Date Generator**: A premium, AI-powered feature for surprise dates, generating complete multi-stop itineraries based on user preferences.
- **Push Notifications**: System for reminders and updates.
- **SEO & Analytics**: Dynamic meta tags, Open Graph, Schema.org, and Google Analytics 4.
- **Admin Features**: CRUD operations for content, filter metadata, user suggestion moderation, CRM, database seeding, payout management, package management UI, and prospect outreach management for tracking partnership campaigns. Includes an admin UI for managing outreach to businesses, tracking prospects through a pipeline, and converting user suggestions into prospect businesses.
- **Simplified Partner Program**: Streamlined partnership system with three tiers, supporting immediate Stripe checkout and a contact form for commission-based partnerships.
- **Combined Partner Onboarding Flow**: Allows users to sign up for partner accounts without prior regular account creation, featuring tokenized sessions and auto-login after payment verification.
- **Partner Dashboard**: Comprehensive dashboard with Stripe Connect integration for automatic payment splitting, revenue tracking, payment method display, tier information, business profile management, redemption history, and activity submission.
- **Partner Activity Approval Workflow**: Partners submit activities for administrator review and approval/rejection.
- **Stripe Connect Automation**: Facilitates automatic payment splitting (90% to partner, 10% platform) upon successful Stripe Connect verification.
- **Email-Based Communication**: Uses Resend for partner communications (welcome, notifications, updates).
- **Revenue Share Configuration**: Default 90% revenue share for partners, configurable per business entity.
- **Dual Payment Model**: Supports automatic split via Stripe Connect and manual payouts processed by admins.
- **Admin Payout Management**: Interface for managing and marking manual payouts as paid.
- **Redemption System**: Unique redemption codes and QR codes generated for package purchases, integrated with Stripe webhooks and email confirmations.
- **Branded Member Checklist**: Interactive, shareable checklist system for purchased packages, tracking activity completion.
- **Gift Shop**: Curated romantic gifts with admin CRUD interface and public storefront.
- **Social Media Sharing Campaign**: Integrated CTAs in emails and frontend for Instagram sharing using @LovebirdsAgency and #LovebirdsDateNight.
- **Activity Collections**: Users can create shareable collections of activities. Free activities are immediately accessible, while paid activities can be purchased individually by recipients with automatic revenue sharing or manual payouts.
- **Feature Flags System**: Centralized configuration for toggling features across frontend and backend.
- **Google Places Batch Ingestion & Promotion System** (Nov 20, 2024):
  - **Purpose**: Automated content generation for 3,000+ real activities (6 categories × 50 US cities × 10 activities) using Google Places API
  - **Architecture**: Background worker system with job queue, rate limiting, retry logic, and admin monitoring UI
  - **Database Tables**: `ingestion_jobs` (tracks batch jobs by city/category), `ingestion_results` (stores Google Places data)
  - **Rate Limiting**: Enforces 2 QPS limit with 500ms delays between API calls, even on failures (uses try/finally blocks)
  - **Duplicate Handling**: Detects PostgreSQL unique constraint violations (error code 23505) and skips without counting as failures
  - **Admin UI**: IngestionManager component in admin dashboard for job initialization, worker control, progress monitoring, and promotion controls
  - **Worker Features**: Sequential job processing, automatic retry for failures (max 3 retries), real-time stats updates
  - **Configuration**: Defined in `server/config/placesIngestion.ts` with top 50 US cities and category-specific search queries
  - **Promotion Service** (Nov 20, 2024):
    - **Purpose**: Converts raw Google Places data from ingestion_results table to live activities visible on public site
    - **Field Mapping**: placeName→title, formattedAddress→location, photoUrls→imageUrls, websiteUrl→website, coordinates preserved
    - **Field Truncation**: Automatic truncation to fit schema limits (title: 200 chars, location: 200 chars, website: 500 chars, imageUrl: 500 chars)
    - **City/State Parsing**: Extracts structured city and state from formatted address for filtering
    - **Description Generation**: Uses Google Places editorial summary or generates description from place data
    - **Admin Endpoints**: GET /api/admin/promotion/stats for monitoring, POST /api/admin/promotion/promote-all for background processing, POST /api/admin/promotion/promote-batch for batch operations
    - **Status Tracking**: Each ingestion_result marked as pending→imported/skipped/duplicate with detailed skipReason
    - **Production Results**: Successfully promoted 1,600+ activities from 22 completed ingestion jobs, all activities immediately visible on homepage

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS`.
- **Responsive Design**: Mobile-first approach.
- **Geocoding**: OpenStreetMap Nominatim API with memoization caching. All activities are geocoded with latitude/longitude coordinates and structured address fields.
- **Location-Based Sorting**: Activities sorted by distance from user location (closest first), with featured badges displayed but not affecting sort order.
- **Timestamp Handling**: All timestamp columns use `{ mode: 'string' }` in Drizzle schema for consistency and ISO string serialization.
- **Database Recovery & Management**: Complete database restoration system with helper scripts for maintenance and schema rebuilding. Includes utilities for running migrations, rebuilding schemas, counting data, checking DB connectivity, adding constraints, and geocoding/reparsing addresses.
- **Authentication Fixes** (Nov 18, 2024): 
  - **Session Cookie Configuration**: Changed `secure: true` to `secure: process.env.NODE_ENV === 'production'` to support HTTP in development while maintaining HTTPS security in production
  - **Session Cookie Domain Fix**: Set explicit cookie domain to PUBLIC_BASE_URL hostname in production to ensure sessions persist across OAuth callbacks on custom domains (lovebirds.agency)
  - **Auto-Admin Access**: Primary admin email (familianare@gmail.com) is automatically granted admin privileges on OAuth login
  - **Dev Login Endpoints**: Added environment guards - `/api/dev-login-admin` and `/api/dev-login-partner` only work in development mode (return 404 in production) for security
  - **Dev Login UI**: Added orange "Dev Admin Login" buttons to landing page (only visible in development via `import.meta.env.DEV`) for easy admin access during development
  - **Schema Fixes**: Created migration 0001_add_user_status_columns.sql for missing user columns (wishlist_share_token, is_active, deactivated_at, suspended_at)
  - **Cookie Domain Testing Fix** (Nov 20, 2024): Cookie domain now only set in production (NODE_ENV === 'production'), not in development. This allows playwright e2e tests and local dev sessions to work properly without domain mismatch issues.
- **Admin Drawer Critical Fix** (Nov 19, 2024):
  - **Root Cause**: Activities drawer crashed with blank white screen due to `apiRequest()` returning raw `Response` object without JSON parsing. When sessions expired, browser followed 302 redirect to `/api/login` and returned HTML, which code tried to treat as an array, crashing React.
  - **JSON Parsing Fix**: Updated activities query to call `await response.json()` before using data, ensuring proper JSON parsing
  - **Error Detection**: Broadened `isUnauthorizedError()` to catch plain "Unauthorized" messages in addition to "401: Unauthorized" format
  - **Array Guard**: Added `Array.isArray()` validation to prevent crashes when invalid data received, displaying helpful error UI instead
  - **Removed Auto-Redirects**: Removed 26 automatic `window.location.href` redirects from mutation error handlers that were causing navigation to blank screens on 401 errors
  - **Result**: Drawer now properly displays activities or shows clear error messages with recovery options instead of crashing to blank screen
- **Database Migration & Schema Fix** (Nov 20, 2024):
  - **Problem Identified**: Startup migrations in `server/migrations/startup.ts` ran in dev but NOT in production deployments, causing Google Places photo URLs to fail with "column 'image_url' is of type character varying but expression is of type text" error
  - **Root Cause**: Production deployment containers skip startup migration hooks - they only run locally in dev
  - **Code Cleanup**: Removed non-functional `server/migrations/startup.ts` and `runStartupMigrations()` calls from `server/index.ts` to prevent confusion
  - **Production Solution**: Created admin-accessible database diagnostic UI and HTTP endpoints for schema fixes:
    - `GET /api/admin/database/schema-check` - Checks current schema status
    - `POST /api/admin/database/fix-image-url-column` - Fixes schema via UI button click (handles both missing columns and type mismatches)
  - **Database Diagnostic Component**: Added `DatabaseDiagnostic.tsx` component to admin dashboard showing schema status and one-click fix button
  - **Result**: Database schema fixes now work reliably in production via admin UI, without relying on deployment-time migrations

## External Dependencies

-   **Authentication Service**: Replit Auth
-   **Database Service**: Neon Serverless PostgreSQL
-   **ORM**: Drizzle ORM
-   **Payment Service**: Stripe
-   **AI Service**: Replit AI Integrations (OpenAI GPT-4o-mini)
-   **Analytics Service**: Google Analytics 4
-   **UI Component Libraries**: Radix UI, Tailwind CSS, Lucide React, React Icons
-   **Date Utilities**: Date-fns
-   **Payment UI**: Stripe Elements
-   **Email Service**: Resend
-   **Object Storage**: Replit Object Storage