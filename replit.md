# Lovebirds App

## Overview
Lovebirds is a web application for discovering and managing date night ideas. It offers curated, categorized activities, allows users to save favorites, and provides search functionalities. The application aims to enhance user engagement through gamification, personalized recommendations, a premium subscription model, and an administrative dashboard for content and user management. The project's ambition is to become a leading platform for romantic and leisure activity discovery.

## User Preferences
Preferred communication style: Simple, everyday language.

## Architectural Decisions & Future Reviews

### Google Places Ingestion System (November 21, 2024)
**Current Status**: Using code-based configuration (cities and search queries hardcoded in `server/config/placesIngestion.ts`)
**Decision**: Keep current approach for now since it's working
**Review Date**: ~December 21, 2024 (1 month)
**Reason**: Architect recommends moving to database-driven configuration for admin independence, but user prefers to wait and see if current approach becomes too complex (similar to the activity reporting issue that required refactoring)
**Future Action**: If managing cities/searches through code updates becomes burdensome, migrate to database-driven configuration with admin UI

### Prospect Outreach Integration (November 21, 2024)
**Implementation**: Dual-creation system where Google Places promotion creates BOTH live activities AND prospect businesses
**Workflow**: 
1. Google Places ingestion collects business data (name, address, website, photos, etc.)
2. Promotion to live activities creates:
   - Activity record (public, searchable immediately)
   - Prospect business record (for outreach tracking) - IF website exists
3. Activities display "Claim Your Business" button when linked to unclaimed prospect
4. Business owners can claim, triggering email verification
5. Verification converts prospect → partner business entity, updates all linked activities to show "Verified Partner" badge
**Deduplication**: By website URL (primary key). Places without websites skip prospect creation.
**Future Enhancement**: Add `placeId varchar(200)` column to `prospect_businesses` for deduplication when websites are missing

### Promotion Lock System (November 21, 2024)
**Problem Solved**: Safari retries and slow UI caused overlapping promotion runs, creating 10x duplicate activities (25,935 processed vs 2,432 actual results)
**Root Cause**: `/api/admin/promotion/promote-all` started background jobs without checking locks → returned 200 even when locked → Safari retried → multiple concurrent runs promoted same pending results → duplicate activities
**Implementation**:
1. **In-Memory Lock**: `PromotionService.isPromoting` boolean flag prevents concurrent executions
2. **Route-Level Guard**: Endpoint checks `isPromotionRunning()` BEFORE starting background job
3. **409 Conflict Response**: Returns HTTP 409 immediately if promotion already in progress
4. **Frontend Handling**: Shows user-friendly "Promotion In Progress" toast (not destructive error)
5. **Lock Safety**: Set synchronously before any await points, released in finally block
**Results**: 
- Cleaned up 159 duplicate activities from previous overlapping runs
- Prevented future duplicates by blocking concurrent promotions at route level
- Safari retries now receive proper 409 responses instead of misleading 200s
**Future Enhancement**: Expose lock status in stats endpoint for UI to disable button proactively

### Fallback Images System (November 21, 2024)
**Problem Solved**: Some Google Places results lack photos, leaving activities with blank images
**Implementation**: Category-based fallback images using high-quality Unsplash CDN
**Mapping**:
- Adventurous → Outdoor adventure scene
- Romantic → Romantic couple scene
- Foodie → Restaurant dining scene
- Cultural → Museum/cultural venue
- Relaxing → Spa/meditation scene
- Social → Social gathering scene
**Results**: All 1,539 activities now have beautiful images, with 14 activities backfilled using category-appropriate fallbacks

### Database Performance Optimization (November 21, 2024)
**Problem Solved**: System running very slow with 1,500+ activities due to missing database indexes
**Root Cause**: All queries performed full-table sequential scans on activities, favorites, and reviews tables
**Implementation**: Created 6 critical indexes to optimize common query patterns:
1. `idx_activities_status` - Fast filtering of approved activities
2. `idx_activities_category_status` - Composite index for category + status filtering
3. `idx_activities_status_created_at` - Composite index for status filtering + date ordering
4. `idx_activities_published_at` - Composite index for published date ordering
5. `idx_favorites_user_activity` - Fast user favorites lookups
6. `idx_reviews_activity_created_at` - Fast activity reviews retrieval
**Results**: 
- Query execution time: 3.490ms → 0.152ms (23x faster)
- Query plan: Sequential scan → Index scan backward (optimal)
- API response time: Sub-second for 1,500+ activities
**Production Impact**: With ~27,000 activities in production, indexes will provide even greater performance gains

## System Architecture

### UI/UX Decisions
The frontend utilizes React with TypeScript, Vite, `shadcn/ui` components (built on Radix UI), and Tailwind CSS. Design principles draw inspiration from Material Design, Airbnb, and Linear, featuring Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query. Features include activity browsing with filtering, location-based sorting, activity detail pages, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support.
- **Backend**: Express.js with TypeScript and Node.js, featuring a modular architecture with a service layer. RESTful APIs manage authentication, categories, activities, favorites, reviews, packages, payments, user suggestions, and AI functionalities.
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication, and role-based access control.
- **AI Features**: Integration with Replit AI (OpenAI GPT-4o-mini) for an AI Chatbot Assistant, Content Moderation, Analytics Insights, and Description Enhancement.
- **Gamification & Engagement**: Includes a points system, streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Allows users to create multi-stop date itineraries.
- **Premium Subscription**: A Stripe-powered tier unlocks exclusive features like the Mystery Date Generator.
- **Partner Program**: Streamlined system with three tiers, Stripe Connect integration for automatic payment splitting, a partner dashboard, and activity approval workflow.
- **Redemption System**: Unique redemption codes and QR codes for package purchases, integrated with Stripe webhooks and email confirmations.
- **Admin Features**: CRUD operations for content, user suggestion moderation, CRM, payout management, and prospect outreach management. Includes a robust system for Google Places batch ingestion and promotion of activities.
- **Database Management**: Admin-accessible UI for schema checks and fixes in production, addressing Replit's separate database architecture by auto-creating tables in API endpoints using `CREATE TABLE IF NOT EXISTS` statements.

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS`.
- **Responsive Design**: Mobile-first approach.
- **Geocoding**: OpenStreetMap Nominatim API with memoization caching, ensuring all activities have latitude/longitude coordinates and structured address fields for location-based sorting.
- **Timestamp Handling**: All timestamp columns use `{ mode: 'string' }` in Drizzle schema for consistency and ISO string serialization.
- **Session Management**: Session cookie configuration dynamically set for `secure` and `domain` based on environment for production security and development flexibility.
- **Error Handling**: Enhanced API request handling to prevent UI crashes, specifically in admin drawers, by ensuring proper JSON parsing and adding array guards for data validation.

## External Dependencies

-   **Authentication Service**: Replit Auth
-   **Database Service**: Neon Serverless PostgreSQL
-   **ORM**: Drizzle ORM
-   **Payment Service**: Stripe
-   **AI Service**: Replit AI Integrations (OpenAI GPT-4o-mini)
-   **Analytics Service**: Google Analytics 4
-   **UI Component Libraries**: Radix UI, Tailwind CSS, Lucide React, React Icons
-   **Date Utilities**: Date-fns
-   **Email Service**: Resend
-   **Geocoding API**: OpenStreetMap Nominatim
-   **Object Storage**: Replit Object Storage
-   **Places API**: Google Places API