# Lovebirds App

## Overview
Lovebirds is a web application for discovering and managing date night ideas. It provides curated, categorized activities, allows users to save favorites, and offers search functionalities. The application aims to boost user engagement through gamification, personalized recommendations, and a premium subscription model. An administrative dashboard supports content and user management. The project seeks to become a leading platform for romantic and leisure activity discovery.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes

### Structured Address Fields Implementation (Nov 2024) - PRODUCTION READY ✅
- **Schema Enhancement**: Added structured address fields to activities table (street, city, state, zip_code) with nullable location field that auto-computes from components
- **Database Migration**: Updated location column to be nullable via ALTER TABLE for backwards compatibility
- **Form Improvement**: Admin activity form uses 4-field address input (Street optional, City/State required, ZIP optional) with all fields having proper data-testid attributes
- **Auto-Computation**: Storage layer automatically computes display location field from structured components (e.g., "123 Main St, Cincinnati, OH 45202")
- **Geocoding Enhancement**: Geocoding uses structured fields directly for reliable results (street + city + state + ZIP, fallback to city + state)
- **Route Normalization**: POST and PATCH routes normalize empty strings to undefined for optional fields, auto-convert state to uppercase with null-safe guard, preventing empty inputs from nulling existing data
- **Data Migration**: Successfully migrated 350/360 (97.2%) existing activities from free-form location strings to structured fields using right-to-left state code parsing algorithm
- **Image Upload Fix**: Fixed critical form bug where image uploads erased other form data by using functional setState to prevent stale closure issues
- **Validation**: Zod validation properly returns 400 errors for invalid data (missing city/state), prevents runtime TypeErrors through defensive programming
- **Seed Data**: Removed seed activity creation to prevent corrupting real data with static defaults

### Google Places Photo Integration (Nov 2024) - PRODUCTION READY ✅
- **GooglePlacesService**: Server-side service for fetching business photos from Google Places API with 1-hour memoization cache
- **Secure Proxy Pattern**: Photos served through `/api/google-photo-proxy/:photoReference` endpoint to protect API key from client exposure
- **Admin Workflow**: "Fetch from Google" button in activity form → searches Google Places → previews photos with attributions → imports selected photos
- **API Endpoints**:
  - `POST /api/admin/google-photos/preview`: Fetches photos for preview (admin only)
  - `POST /api/admin/google-photos/import`: Imports selected photos to activity (admin only)
  - `GET /api/google-photo-proxy/:photoReference`: Serves photos with 24-hour cache headers (public)
- **Database Schema**: Added `imageAttributions` (text array) and `googlePlaceId` (varchar) columns to activities table
- **Attribution Display**: HTML attributions from Google stored in database and displayed on activity pages
- **Security**: API key stored server-side only, never exposed to frontend; all photos served through secure proxy
- **Performance**: Memoized search with 1-hour TTL reduces API calls; proxy endpoint includes 24-hour cache headers

## System Architecture

### UI/UX Decisions
The frontend uses React with TypeScript, Vite, and shadcn/ui components built on Radix UI, styled with Tailwind CSS. Design principles draw inspiration from Material Design, Airbnb, and Linear, utilizing Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query. Features include activity browsing with filtering, location-based sorting, activity detail pages, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support.
- **Backend**: Express.js with TypeScript and Node.js, featuring a modular architecture with a service layer. RESTful APIs manage authentication, categories, activities, favorites, reviews, packages, payments, user suggestions, and AI-powered functionalities.
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication, and role-based access control. An automatic database migration system resolves OAuth subject ID mismatches by merging OAuth and partner accounts by email.
- **AI Features**: Integration with Replit AI (OpenAI GPT-4o-mini) for an AI Chatbot Assistant, AI Content Moderation, AI Analytics Insights, and an AI Description Enhancer.
- **Gamification & Engagement**: Includes a points system, streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Allows users to create multi-stop date itineraries.
- **Premium Subscription**: A Stripe-powered tier unlocks exclusive features, with all premium features free until February 1, 2026.
- **Referral Program**: Users earn rewards through unique referral codes.
- **Mystery Date Generator**: A premium, AI-powered feature for surprise dates, generating complete multi-stop itineraries based on user preferences.
- **Push Notifications**: System for reminders and updates.
- **SEO & Analytics**: Dynamic meta tags, Open Graph, Schema.org, and Google Analytics 4.
- **Admin Features**: CRUD operations for content, filter metadata, user suggestion moderation, CRM, database seeding, payout management, package management UI, and **prospect outreach management** for tracking partnership campaigns.
  - **Prospect Outreach Management** (Nov 2024): Admin UI for managing outreach to 60 real Cincinnati businesses for partnership recruitment
    - **Prospect Tracking**: Database of prospect businesses with contact information (email, phone, website), category assignment, and source tracking
    - **Outreach Status Pipeline**: Track prospects through stages: not_contacted → contacted → interested → declined → converted
    - **Filtering & Search**: Filter prospects by category and outreach status for targeted campaign management
    - **Notes System**: Add and edit notes per prospect to track communication history and follow-up tasks
    - **Activity Linking**: View pending activities linked to each prospect business (activities remain hidden from public until prospect converts to partner)
    - **Admin UI Components**: Table-based interface with inline status updates, notes dialog, activities drawer, and real-time updates via TanStack Query
    - **API Endpoints**: GET /api/admin/prospects (list with filters), PATCH /api/admin/prospects/:id (update status/notes), GET /api/admin/prospects/:id/activities (view linked activities)
  - **Suggestion-to-Prospect Conversion** (Nov 2024): Community-driven prospect pipeline enabling conversion of user suggestions into claimable prospect businesses
    - **Website Field**: User suggestions now include optional website URL field for business identification
    - **Conversion Flow**: Admins can convert approved suggestions with websites into prospect businesses via "Convert to Prospect" button
    - **Duplicate Prevention**: System validates against existing prospect websites using UNIQUE constraint on prospect_businesses.website
    - **Data Preservation**: Suggestion details (title, description, category, location) automatically populate prospect fields
    - **Default Status**: Converted prospects start with outreachStatus 'not_contacted' for tracking
    - **Notes Transfer**: Original suggestion description and user ID preserved in prospect notes for context
    - **API Endpoint**: POST /api/admin/suggestions/:id/convert-to-prospect validates and creates prospect from approved suggestion
- **Simplified Partner Program**: Streamlined partnership system with three tiers (Basic, Professional, Enterprise), supporting immediate Stripe checkout for paid tiers and a contact form for commission-based partnerships.
- **Combined Partner Onboarding Flow**: Allows users to sign up for partner accounts without prior regular account creation, featuring tokenized sessions and auto-login after payment verification.
- **Partner Dashboard**: Comprehensive dashboard with Stripe Connect integration for automatic payment splitting, revenue tracking, payment method display, tier information, business profile management, redemption history, and activity submission.
- **Partner Activity Approval Workflow**: Partners submit activities with pending status, which administrators review and approve/reject via the admin dashboard.
- **Stripe Connect Automation**: Facilitates automatic payment splitting (90% to partner, 10% platform) upon successful Stripe Connect verification.
- **Email-Based Communication**: Uses Resend for partner communications (welcome, notifications, updates).
- **Revenue Share Configuration**: Default 90% revenue share for partners, configurable per business entity.
- **Dual Payment Model**: Supports automatic split via Stripe Connect and manual payouts processed by admins.
- **Admin Payout Management**: Interface for managing and marking manual payouts as paid.
- **Redemption System**: Unique redemption codes (LB-XXXXXX) and QR codes generated for package purchases, integrated with Stripe webhooks and email confirmations.
- **Branded Member Checklist**: Interactive, shareable checklist system for purchased packages, tracking activity completion.
- **Gift Shop**: Curated romantic gifts with admin CRUD interface and public storefront.
- **Social Media Sharing Campaign** (Nov 2024): Comprehensive Instagram marketing campaign encouraging users and partners to share date night photos with @LovebirdsAgency and #LovebirdsDateNight
  - **Email Integration**: Social sharing CTAs in all transactional emails (activity purchases, package confirmations, package checklists, collection sharing, partner welcome/approval emails)
  - **Frontend CTAs**: Branded cards on checklist pages and collection detail pages with Instagram icon, badges, and professional messaging
  - **Dual Messaging Strategy**: User-facing emails emphasize community/inspiration/being featured; partner-facing emails emphasize business awareness/traffic benefits
  - **Consistent Branding**: All touchpoints use @LovebirdsAgency tag and #LovebirdsDateNight hashtag for unified social proof and brand building
  - **Professional Design**: Email templates use inline styles with gradient backgrounds; frontend cards follow shadcn/ui patterns with proper spacing and typography
- **Activity Collections**: Users can create shareable collections of activities. Free activities are immediately accessible, while paid activities can be purchased individually by recipients with **automatic revenue sharing** (when partner has Stripe Connect enabled) or manual payouts (when not enabled). 
  - **Individual Activity Purchase Flow** (Nov 2024): POST /api/activities/:id/checkout creates Stripe checkout sessions with automatic Stripe Connect revenue splitting
    - **With Stripe Connect**: When business has `useAutomaticSplit: true`, `stripeAccountId` set, and `stripeAccountStatus: 'active'`, payment automatically splits via Stripe (90% → Partner Stripe account instantly, 10% → Platform as application fee)
    - **Without Stripe Connect**: All funds go to platform Stripe account, admin processes manual payout later tracked in `activity_purchases.vendorPayoutCents`
    - **Conditional Logic**: System checks business entity status and conditionally applies `payment_intent_data.transfer_data` and `application_fee_amount` to checkout session
    - **Pattern**: Mirrors package checkout Stripe Connect implementation for consistency
    - **Webhook Handling**: Stripe webhook at /api/webhooks/stripe updates purchase status to 'paid', generates LB-XXXXXX redemption code, sends email confirmation - split happens automatically via Stripe when configured
- **Feature Flags System**: Centralized configuration (`shared/featureFlags.ts`) for toggling features across frontend and backend.

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS`.
- **Responsive Design**: Mobile-first approach.
- **Geocoding**: OpenStreetMap Nominatim API with memoization caching. All 53 Cincinnati activities geocoded with latitude/longitude coordinates.
- **Location-Based Sorting** (Nov 2024): **CRITICAL CORE FEATURE** - Activities sorted by distance from user location (closest first), with featured badges displayed but not affecting sort order. This ensures local activities always appear at the top of the list, which is the essential purpose of the platform.
- **Timestamp Handling**: All timestamp columns use `{ mode: 'string' }` in Drizzle schema for consistency and ISO string serialization across API boundaries.

## External Dependencies

-   **Authentication Service**: Replit Auth
-   **Database Service**: Neon Serverless PostgreSQL
-   **ORM**: Drizzle ORM
-   **Payment Service**: Stripe
-   **AI Service**: Replit AI Integrations (OpenAI GPT-4o-mini)
-   **Analytics Service**: Google Analytics 4
-   **Google Places API**: Business search and photo fetching for activity enrichment
-   **UI Component Libraries**: Radix UI, Tailwind CSS, Lucide React, React Icons
-   **Date Utilities**: Date-fns
-   **Payment UI**: Stripe Elements
-   **Development Tools**: Vite, esbuild, TypeScript, Drizzle Kit
-   **Object Storage**: Replit Object Storage
-   **Email Service**: Resend