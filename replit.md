# Lovebirds App

## Overview
Lovebirds is a web application designed to help users discover and manage date night ideas. It offers curated, categorized activities, allows users to save favorites, and provides search functionalities. The application aims to enhance user engagement through gamification, personalized recommendations, and a premium subscription model. An administrative dashboard facilitates content and user management. The project aims to become a leading platform in the romantic and leisure activity discovery space.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend utilizes React with TypeScript, Vite, and shadcn/ui components built on Radix UI, styled with Tailwind CSS. Design principles are inspired by Material Design, Airbnb, and Linear, featuring Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query and local React state. Features include activity browsing with advanced filtering (price, time, duration, location, radius), location-based sorting, activity detail pages with reviews and social sharing, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support.
  - **Location Controls**: Users can search any city/location (e.g., "Boston, MA") and filter by radius (5, 10, 25, 50, 100 miles). Features 800ms debouncing to prevent excessive API calls and server-side caching with 1-hour TTL for geocoding results.
- **Backend**: Express.js with TypeScript and Node.js using a modular architecture:
  - **Service Layer**: Business logic extracted into dedicated services (`ActivityService`, `PackageService`) for reusability and testing
  - **Route Organization**: Modular routers split into `server/routes/activities.ts` and `server/routes/packages.ts`, mounted in main `routes.ts`
  - **APIs**: RESTful endpoints for authentication, categories, activities, favorites, reviews, packages, payments (Stripe), user suggestions, and AI-powered features
  - **Featured Expiration**: All activity endpoints validate `featuredUntil` to prevent expired items from appearing as featured
  - **Distance Calculations**: Uses miles (Earth radius: 3959) for all distance calculations and radius filtering
  - **Route Ordering**: Specific routes (e.g., `/favorites`) declared before catch-all parameter routes (e.g., `/:id`) to prevent routing conflicts
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication with a PostgreSQL store, and role-based access control for admin routes.
- **AI Features**: Integrated Replit AI (OpenAI GPT-4o-mini) for:
  - **AI Chatbot Assistant**: Floating chat widget accessible to all authenticated users. Provides natural language date planning assistance, searches activities based on user queries, and displays clickable activity recommendation cards. Stateless conversations with concise, helpful responses (endpoint: POST /api/ai/chat).
  - **AI Content Moderation**: Moderates user-submitted suggestions for appropriateness.
  - **AI Analytics Insights**: Generates actionable insights for the admin dashboard.
  - **AI Description Enhancer**: Improves activity descriptions for admin content creation.
  - All AI features include comprehensive error handling and user notifications.
- **Gamification & Engagement**: Includes a points system, weekly streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Allows users to create multi-stop date itineraries with notes and scheduling.
- **Premium Subscription**: A Stripe-powered tier ($9.99/month) unlocks features like mystery dates and exclusive challenges.
- **Referral Program**: Users receive unique referral codes to earn rewards.
- **Mystery Date Generator**: A premium, AI-powered feature for surprise date experiences based on user preferences.
- **Push Notifications**: System for challenge reminders, streak notifications, badge unlocks, and mystery date reveals.
- **SEO & Analytics**: Dynamic meta tags, Open Graph tags, Schema.org, and Google Analytics 4 integration.
- **Admin Features**: CRUD for categories and activities, filter metadata management, user suggestion moderation, a members CRM, database seeding, and payout management at `/admin/payouts`. Includes a comprehensive UI for package management.
- **Partner Dashboard**: A dedicated dashboard for business partners with revenue analytics, promo code management, transaction history, editable business profiles, and dual-mode payment settings. Requires `isBusiness` flag for access. Automated email notifications are sent upon partner approval.
- **Dual Revenue Distribution**: Business partners can choose between two payment modes:
  - **Automatic Split Payments**: Real-time revenue sharing via Stripe Connect destination charges. Partners connect their Stripe account through OAuth, and payments are automatically split at purchase time.
  - **Manual Payouts**: Platform tracks pending payouts, admins process payments manually. Includes pending balance display and payout history.
  - **Smart Toggle**: Payment method toggle is blocked until Stripe account is fully connected and verified, preventing configuration errors.
  - **Stripe Connect Flow**: Seamless onboarding with account creation, OAuth authorization, and automatic status verification.
- **Partner Growth Suite** (November 2025): Comprehensive business partnership enhancement system with full-stack implementation:
  - **Database Schema**: 8 tables (partner_campaigns, partner_messages, partner_goals, partner_milestones, partner_analytics_events, partner_documents, partner_success_metrics, partner_announcements) for tracking campaigns, communications, goals, achievements, and analytics
  - **Backend Architecture**: 4 dedicated services (PartnerAnalyticsService, PartnerCampaignService, PartnerMessagingService, PartnerMilestoneService) with modular route organization
  - **Security**: Tenant ownership verification in all messaging/milestone routes to prevent cross-partner access; Zod validation on analytics event ingestion
  - **Advanced Analytics Dashboard** (`/partner/analytics`): 
    - Conversion funnels (views → clicks → purchases → redemptions)
    - Benchmark performance comparisons vs. industry averages
    - Traffic source analysis with PieCharts and visit tracking
    - Redemption patterns by hour and day of week
    - Customer insights (AOV, repeat rate, total customers)
    - Revenue trends with daily/weekly/monthly views
    - Memoized date ranges to prevent infinite query refetching
  - **Campaign Builder** (`/partner/campaigns`): Create seasonal, flash deal, and bundle campaigns with discount management, date ranges, and performance tracking
  - **Communication Hub** (`/partner/communications`): Two-way messaging between partners and admins, announcement center for platform updates, unread message tracking
  - **Milestones & Goals** (`/partner/milestones`): Achievement tracking system, custom goal creation (revenue/bookings/customers/reviews), progress monitoring with deadline tracking
  - **Navigation Integration**: Partner Dashboard (`/partner-dashboard`) with Growth Suite feature cards linking to all sub-features
  - **Technical Implementation**: Uses TanStack Query for data fetching, Recharts for analytics visualizations, Zod for validation, proper data transformations for chart components

### Feature Specifications
- **Activities**: Include title, description, location (with latitude/longitude for distance calculations), images, category, price range, time, and duration. Can be free or paid with `isPaid` flag and `price`. Activities are sorted by featured status first, then by proximity to user's location or searched location.
  - **Distance Filtering**: Activities can be filtered by radius from either the user's current GPS location or a custom-searched location. Uses Haversine formula for accurate distance calculations.
- **Reviews**: User reviews with star ratings and comments.
- **Packages**: Premium activity packages with name, description, price, included activities, and multiple images.
- **Redemption System**: Complete purchase redemption workflow:
  - Unique redemption codes (LB-XXXXXX format) generated for each package purchase
  - QR code generation for convenient scanning at business locations
  - User purchase history page (`/purchases`) displays all purchases with codes and statuses
  - Partner redemption dashboard allows business partners to validate and redeem codes
  - Stripe webhook automation: Generates codes and sends confirmation emails on successful payment
  - Email confirmations sent via Resend with package details and redemption codes
  - Single-use codes prevent fraud with redemption tracking (timestamp, business ID)
  - Status tracking: "Pending" → "Ready to Redeem" → "Redeemed"
- **Branded Member Checklist** (November 2025): Interactive activity completion tracking system for purchased packages:
  - **Database Schema**: `purchases.checklistToken` (unique UUID for shareable links), `activity_completions` table (tracks which activities are marked complete with purchase_id, activity_id, user_id, completed_at)
  - **Public Checklist Pages** (`/checklist/:token`): Token-based authorization enables public sharing while maintaining security. Anyone with the unique link can view and mark activities complete.
  - **Interactive Features**: 
    - Activity cards with checkboxes for marking completion
    - Real-time progress bar showing completion percentage
    - Celebration message when 100% complete (clean, playful design with Lovebirds branding)
    - Guards against NaN when packages have zero activities
  - **Email Delivery**: "Send My Checklist" button integrated into purchases page (`/purchases`)
    - Branded HTML email template featuring Lovebirds logo and colors (#E91E63 primary)
    - Clean, playful design with visual activity list and CTA button
    - Sent from: Lovebirds <connect@lovebird.agency>
    - Requires `RESEND_API_KEY` environment variable for email functionality
  - **Backend API Routes**:
    - GET `/api/checklist/:token` - Public endpoint returns checklist data (purchase, package, activities with completion status)
    - POST `/api/checklist/toggle` - Public endpoint with token validation, toggles activity completion
    - POST `/api/checklist/send` - Authenticated endpoint sends branded email with checklist link
  - **Security Model**: Token validation prevents unauthorized completion toggles while allowing shared link access. Similar to wishlist sharing pattern with unguessable UUID tokens.
- **Suggestions**: User-submitted date ideas for admin moderation.
- **Quiz**: A 5-question personalized recommendation system.
- **Wishlists**: Users can save activities, add notes, and share publicly via a unique, unguessable token. Includes duplicate prevention and ownership verification.
- **Gift Shop** (November 2025): Curated romantic gifts with dual monetization strategy:
  - **Database Schema**: `gifts` table stores curated gift items with name, description, price (integer cents), imageUrl, affiliateLink, category, featured status, and active status
  - **Admin Management** (`/admin/gifts`): Complete CRUD interface for managing gift inventory. Admin can add/edit/delete gifts with categories (Flowers, Jewelry, Chocolates, Perfume, Gifts, Experiences), pricing in USD (auto-converted to cents), images, affiliate links, and featured status. Access requires admin role.
  - **User Storefront** (`/gifts`): Public-facing gifts page displays curated selection with featured items section, category organization, and affiliate partner integration (Amazon, Etsy, Uncommon Goods)
  - **Dual Monetization**: Supports both direct sales and affiliate marketing. Gifts can have affiliate links (Amazon Associates, Awin, etc.) or be sold directly through the platform
  - **Price Handling**: Admin form accepts decimal dollar amounts (e.g., 49.99), which are automatically converted to integer cents (4999) for database storage. User-facing pages display prices in dollars with proper formatting.
  - **API Routes**: GET `/api/gifts` (public, active gifts only), GET `/api/admin/gifts` (admin only), POST `/api/admin/gifts` (admin only), PATCH `/api/admin/gifts/:id` (admin only), DELETE `/api/admin/gifts/:id` (admin only)
- **PWA**: Manifest.json, service worker for offline caching, app shortcuts, and network-first caching.
- **Legal Documentation**: Terms of Service and Privacy Policy available at `/terms` and `/privacy`.

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface with `DatabaseStorage` for abstraction.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS` for a consistent and maintainable UI.
- **Responsive Design**: Mobile-first approach with optimized layouts.
- **Geocoding**: OpenStreetMap Nominatim API for converting location names to coordinates. Implements memoization caching (1-hour TTL, 100-entry max) with case-insensitive normalization to prevent redundant API calls and respect rate limits.

## External Dependencies

-   **Authentication Service**: Replit Auth (OpenID Connect provider)
-   **Database Service**: Neon Serverless PostgreSQL
-   **ORM**: Drizzle ORM
-   **Payment Service**: Stripe
-   **AI Service**: Replit AI Integrations (OpenAI GPT-4o-mini)
-   **Analytics Service**: Google Analytics 4
-   **UI Component Libraries**: Radix UI, Tailwind CSS, Lucide React, React Icons
-   **Date Utilities**: Date-fns
-   **Payment UI**: Stripe Elements (@stripe/react-stripe-js, @stripe/stripe-js)
-   **Development Tools**: Vite, esbuild, TypeScript, Drizzle Kit
-   **Object Storage**: Replit Object Storage
-   **Email Service**: Resend (for transactional emails)