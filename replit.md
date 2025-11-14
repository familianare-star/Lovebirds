# Lovebirds App

## Overview
Lovebirds is a web application designed to help users discover and manage date night ideas. It offers curated, categorized activities, allows users to save favorites, and provides search functionalities. The application aims to enhance user engagement through gamification, personalized recommendations, and a premium subscription model. An administrative dashboard facilitates content and user management. The project aims to become a leading platform in the romantic and leisure activity discovery space.

## User Preferences
Preferred communication style: Simple, everyday language.

## Hidden Features (Frontend Only)
The following features are hidden from the frontend UI to streamline the user experience. All backend functionality remains fully intact and can be re-enabled by uncommenting routes in `client/src/App.tsx` and navigation items in `client/src/pages/home.tsx`:
- **Premium Subscription** (`/premium`) - All backend subscription APIs remain functional
- **Mystery Dates** (`/mystery-dates`) - AI-powered surprise date generator backend intact
- **Itineraries** (`/itineraries`) - Multi-stop date planning backend intact  
- **Rewards** (`/rewards`) - Gamification system (points, badges, challenges) backend intact

## System Architecture

### UI/UX Decisions
The frontend utilizes React with TypeScript, Vite, and shadcn/ui components built on Radix UI, styled with Tailwind CSS. Design principles are inspired by Material Design, Airbnb, and Linear, featuring Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query. Features include activity browsing with advanced filtering, location-based sorting, activity detail pages, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support. Location search includes debouncing and server-side caching for geocoding.
- **Backend**: Express.js with TypeScript and Node.js using a modular architecture with a service layer and organized routes. RESTful APIs cover authentication, categories, activities, favorites, reviews, packages, payments (Stripe), user suggestions, and AI-powered features. Distance calculations use miles and specific route ordering prevents conflicts.
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication, and role-based access control. **Partner OAuth Fix** (Nov 2024): Implemented automatic database migration system to resolve OAuth subject ID mismatch. Added `replit_sub` column to users table with unique index. Authentication logic updated to merge OAuth and partner accounts by email, allowing partners created via partner onboarding to successfully log in with Replit Auth (Google, GitHub, Email). Migration runs automatically on server startup via `server/migrations/startup.ts`.
- **AI Features**: Integrated Replit AI (OpenAI GPT-4o-mini) for:
  - **AI Chatbot Assistant**: Provides natural language date planning assistance and activity recommendations.
  - **AI Content Moderation**: Moderates user-submitted suggestions.
  - **AI Analytics Insights**: Generates insights for the admin dashboard.
  - **AI Description Enhancer**: Improves activity descriptions.
- **Gamification & Engagement**: Includes a points system, streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Allows users to create multi-stop date itineraries. Accessible via navigation menu at `/itineraries`.
- **Premium Subscription**: A Stripe-powered tier ($9.99/month) unlocks exclusive features. **Launch Strategy**: All premium features are free for all users until February 1, 2026 to build user base before pre-Valentine's paywall activation. Implemented server-side via `isUserPremium()` check.
- **Referral Program**: Users earn rewards through unique referral codes.
- **Mystery Date Generator**: A premium feature for AI-powered surprise dates. Accessible via navigation menu at `/mystery-dates`. Users create mystery dates by selecting budget range, vibe (e.g., "romantic", "adventurous"), and reveal time. Upon reveal, GPT-4o-mini AI automatically generates complete multi-stop itineraries including:
  - **AI-Generated Itinerary**: Creative title, romantic description, and 3-5 curated activity stops based on user preferences
  - **Validation & Fallback**: AI-suggested activities are validated against available activities; falls back to deterministic selection if <3 valid stops
  - **Database Schema**: `mystery_dates` table with vibe field and nullable itineraryId (created on reveal, not creation)
  - **Features**: Countdown timers, manual reveal button, locked/revealed states, timezone-aware reveal scheduling (timestamptz)
- **Push Notifications**: System for reminders and updates.
- **SEO & Analytics**: Dynamic meta tags, Open Graph, Schema.org, and Google Analytics 4.
- **Admin Features**: CRUD for content, filter metadata, user suggestion moderation, CRM, database seeding, payout management, and package management UI.
- **Simplified Partner Program**: Streamlined partnership system featuring three tiers (Basic, Professional, Enterprise) with immediate Stripe checkout for paid tiers and contact form submission for commission-based partnerships. Partners are directly linked to their tier via `partnershipTierId` on business entities.
- **Combined Partner Onboarding Flow** (Updated Nov 2024):
  - **No Auth Required**: Users can sign up for partner accounts WITHOUT creating a regular account first
  - **Flow**: Browse tiers → Fill business info → Stripe checkout → Auto-account creation + auto-login → Dashboard access
  - **Tokenized Sessions**: Each signup creates a 24-hour session with crypto-secure token for state persistence
  - **API Endpoints**: 
    - `POST /api/partner/start` - Creates onboarding session with token (no auth)
    - `POST /api/partner/checkout` - Creates Stripe session using token (no auth)
    - `POST /api/partner/complete` - Verifies payment, creates account, establishes auth session via req.login() (no auth required for call)
  - **Auto-Login**: After payment verification, server calls req.login() to establish authenticated session automatically
  - **Security**: 64-char random tokens, 24hr expiry, status enforcement (pending→checkout_created→completed), Stripe validation, replay protection
  - **Session Cookies**: HttpOnly, SameSite=lax, secure in production (HTTPS), 7-day TTL
  - **Database**: `partner_onboarding_sessions` table tracks flow, auto-creates user account with isBusiness=true
  - **Custom Tier**: Contact form submission for commission-based partnerships (existing flow)
- **Partner Dashboard**: Comprehensive dashboard featuring:
  - **Stripe Connect Integration**: Partners can connect their Stripe accounts for automatic payment splitting. Once connected and verified, payments are instantly split with partners receiving 90% directly to their account and platform retaining 10% as fee.
  - **Revenue Tracking**: Real-time earnings display showing total earnings, total sales, and revenue share breakdown from redemptions.
  - **Payment Method Display**: Shows whether partner uses automatic split (via Stripe Connect) or manual payouts.
  - **Partnership Tier Info**: Displays current tier benefits and pricing.
  - **Business Profile**: Contact information and location details.
  - **Redemption History**: Complete list of package redemptions with revenue share amounts.
  - **Activity Submission**: Partners can submit paid activities for admin approval via a comprehensive form including title, description, category selection, location, pricing, and image upload. All submissions start with `approvalStatus: "pending"`.
- **Partner Activity Approval Workflow** (Nov 2024):
  - **Submission Flow**: Partners submit activities via `/partner-dashboard-simple` with full activity details (title, description, category, location, price, images)
  - **Admin Review**: Admin dashboard at `/admin` includes "Pending Activities" section showing all activities with `approvalStatus: "pending"`
  - **Approval Actions**: Admin can approve (sets status to "approved", makes activity live) or reject (sets status to "rejected")
  - **API Endpoints**:
    - `POST /api/partner/activities` - Creates activity with pending status (requires isBusiness role)
    - `GET /api/activities/admin/pending` - Returns pending activities (requires isAdmin role)
    - `POST /api/activities/admin/:id/approve` - Approves activity (requires isAdmin role)
    - `POST /api/activities/admin/:id/reject` - Rejects activity (requires isAdmin role)
  - **Security**: Storage layer validates admin role before approval, enforces status transitions (pending→approved/rejected), validates approvedByUserId belongs to admin user
  - **Database Schema**: `activities.approvalStatus`, `activities.approvedByUserId`, `activities.approvedAt` track approval lifecycle
- **Stripe Connect Automation**: 
  - Partners initiate connection through dashboard `/partner-dashboard`
  - System creates Stripe Connect account and redirects to onboarding
  - Upon successful verification, `useAutomaticSplit` flag is automatically enabled
  - Future package purchases automatically split payments (90% to partner, 10% platform fee)
  - Uses Stripe's `application_fee_amount` and `transfer_data.destination` for instant settlement
- **Email-Based Communication**: Partner communications handled via Resend email service for welcome messages, notifications, and operational updates. No in-app messaging system.
- **Revenue Share Configuration**: Default 90% revenue share for partners (configurable per business entity or package override). Platform retains 10% as application fee.
- **Dual Payment Model**:
  - **Automatic Split**: Via Stripe Connect for instant payouts (90/10 split)
  - **Manual Payout**: For partners without Stripe Connect, admin processes payouts manually via `/admin/payouts`
- **Admin Payout Management**: Dedicated interface at `/admin/payouts` for viewing pending manual payouts and marking them as paid. Includes statistics on pending amounts and payout history.
- **Redemption System**: Unique redemption codes (LB-XXXXXX) and QR codes generated for package purchases. User purchase history, partner redemption dashboard, Stripe webhook automation, and email confirmations (via Resend) are integrated. Codes are single-use with status tracking.
- **Branded Member Checklist**: Interactive activity completion tracking system for purchased packages. Features public, shareable checklist pages via unique tokens, interactive checkboxes, a progress bar, and completion celebrations. Email delivery of checklist links is integrated.
- **Gift Shop**: Curated romantic gifts with a dual monetization strategy (direct sales/affiliate marketing). Includes an admin CRUD interface for managing gifts and a public storefront with categories and featured items.
- **Activity Collections**: Users can create curated collections of activities (both free and paid) to gift and share. Collections support a **hybrid model** where:
  - **Free activities**: Immediately accessible to recipients
  - **Paid activities**: Display "Requires Purchase" badge with individual "Purchase ($X.XX)" buttons. Recipients can purchase paid activities directly through Stripe checkout with automatic revenue sharing.
  - **Individual Purchase Flow**: Each paid activity in a collection can be purchased separately via POST /api/activities/:id/checkout endpoint. Creates activity_purchases record, generates unique LB-XXXXXX redemption code upon payment completion, and sends confirmation email via Resend.
  - **Revenue Sharing**: Supports configurable revenue split (default 90% vendor / 10% platform) based on activity's businessEntityId and revenueSharePercent settings.
  - **Collection Features**: Multi-select activity picker, personalized messages, unique share links, email delivery, management page (`/my-collections`) with copy/view/delete actions. Public view at `/collection/:token` with purchase UI for paid activities.
- **Feature Flags System** (Nov 2024):
  - **Configuration File**: `shared/featureFlags.ts` - Centralized feature toggles accessible from frontend and backend
  - **PROMO_CODES Flag** (Currently disabled): Partner promo code creation and offline revenue tracking feature
    - **Database Tables**: `partnerPromoCodes`, `partnerTransactions` (fully implemented and preserved)
    - **Backend APIs**: Complete CRUD endpoints at `/api/admin/promo-codes` (GET, POST, PATCH for deactivation)
    - **Storage Layer**: Full implementation with createPromoCode, getPromoCodesByBusinessId, deactivatePromoCode methods
    - **UI State**: Hidden from admin dashboard when flag is false; React Query hooks disabled to prevent network calls
    - **Re-enabling Instructions**:
      1. Set `PROMO_CODES: true` in `shared/featureFlags.ts`
      2. Implement POS webhook integration (Square, Toast, Clover, etc.) to receive transaction data
      3. Create partner documentation explaining how to share promo codes with customers
      4. Add webhook endpoint to receive external POS transactions (e.g., `POST /api/webhooks/pos-transaction`)
      5. Test end-to-end flow: Create code → Share with partner → Partner uses at POS → Transaction recorded → Revenue calculated
      6. Verify UI appears in admin dashboard with promo code management and transaction tracking
    - **Purpose**: Track offline sales at partner physical locations via promotional codes integrated with POS systems
    - **Use Case**: Partner restaurants/venues can offer Lovebirds discount codes; when customers use codes at checkout, POS webhooks notify platform to calculate revenue share

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS`.
- **Responsive Design**: Mobile-first approach.
- **Geocoding**: OpenStreetMap Nominatim API with memoization caching.
- **Timestamp Handling**: All timestamp columns use `{ mode: 'string' }` in Drizzle schema for consistency between frontend and backend. Timestamps are serialized as ISO strings across the API boundary.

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
-   **Development Tools**: Vite, esbuild, TypeScript, Drizzle Kit
-   **Object Storage**: Replit Object Storage
-   **Email Service**: Resend