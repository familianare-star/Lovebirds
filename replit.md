# Lovebirds App

## Overview

Lovebirds is a web application designed to help users discover and manage date night ideas. It offers curated activities categorized for various interests, allows users to save favorites, and provides search functionalities. The application aims to enhance user engagement through gamification, personalized recommendations, and a premium subscription model. An administrative dashboard facilitates content and user management. The project envisions significant market potential by providing a comprehensive solution for date planning and aims to become a leading platform in the romantic and leisure activity discovery space.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend uses React with TypeScript, Vite, and shadcn/ui components built on Radix UI, styled with Tailwind CSS. Design principles draw from Material Design, Airbnb-inspired activity cards, and a Linear-inspired admin interface. Typography uses Inter for body text and Playfair Display for headings. The layout is responsive and mobile-first, supporting light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query for server state and local React state for UI. Features include activity browsing with advanced filtering (price, time, duration), location-based sorting, activity detail pages with reviews and social sharing, favorites, premium packages, user suggestions, a personalized quiz, and a digital business card. PWA support is implemented for installability.
- **Backend**: Express.js with TypeScript and Node.js. It provides RESTful APIs for authentication, categories, activities, favorites, reviews, packages, payments (Stripe), user suggestions, and AI-powered features. Admin-only endpoints manage content and user suggestions.
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication with a PostgreSQL store, and role-based access control for admin routes.
- **Middleware**: Includes JSON/URL-encoded parsing, request logging, and authentication/authorization checks.
- **AI Features**: Comprehensive AI integration using Replit AI Integrations (OpenAI GPT-4o-mini):
  * **AI Chatbot**: User-facing date planning assistant accessible via floating button for authenticated users
  * **AI Content Moderation**: Admin tool for reviewing user suggestions with fail-closed security (errors require manual review)
  * **AI Analytics Insights**: Admin dashboard feature generating business insights from app analytics
  * **AI Description Enhancer**: Admin tool for improving activity descriptions during content creation
  * All AI features include proper error handling, loading states, and user-friendly toast notifications
- **Gamification & Engagement**: Implemented features include a points system, weekly streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Users can create multi-stop date itineraries with custom notes and scheduling.
- **Premium Subscription**: A Stripe-powered subscription tier ($9.99/month) unlocks premium features like mystery dates and exclusive challenges.
- **Referral Program**: Users get unique referral codes to earn rewards for successful referrals.
- **Mystery Date Generator**: A premium feature that uses AI to generate surprise date experiences based on user preferences.
- **Push Notifications**: System for challenge reminders, streak notifications, badge unlocks, and mystery date reveals.
- **SEO & Analytics**: Comprehensive SEO with dynamic meta tags, Open Graph tags, Schema.org structured data, and Google Analytics 4 integration.
- **Admin Features**: Admin dashboard includes CRUD operations for categories and activities, filter metadata management, user suggestion moderation with AI assistance, a members CRM, and database seeding.
- **Partner Dashboard**: Business partners have a dedicated dashboard showing revenue analytics, promo code management, transaction history, and editable business profile. Accessible only to users with `isBusiness` flag through protected routes.

### Feature Specifications
- **Activities**: Include title, description, location (with latitude/longitude for proximity sorting), multiple images (up to 7), category, price range, time of day, and duration. Activities can be free or paid (Groupon-style) with `isPaid` boolean flag and `price` in cents for individual purchases.
- **Reviews**: User reviews with star ratings and optional comments.
- **Packages**: Premium activity packages with name, description, price, and included activities. Support multiple images (up to 7) with image gallery navigation on detail pages.
- **Suggestions**: User-submitted date ideas that can be moderated by admins.
- **Quiz**: A 5-question personalized recommendation system dynamically scores activities based on user preferences.
- **Wishlists**: Users can save activities to a personal wishlist with optional notes and share their wishlist publicly via a unique unguessable share token. Includes duplicate prevention and ownership verification.
- **PWA**: Manifest.json, service worker for offline caching, app shortcuts, and network-first caching.

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface with `DatabaseStorage` for database operations, allowing for storage abstraction.
- **UI Component System**: Leveraging `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS` for a consistent and maintainable UI.
- **Responsive Design**: Mobile-first approach with optimized layouts, including a 2-column activity grid on mobile.

## External Dependencies

-   **Authentication Service**: Replit Auth (OpenID Connect provider)
-   **Database Service**: Neon Serverless PostgreSQL
-   **ORM**: Drizzle ORM
-   **Payment Service**: Stripe (for secure payment processing and subscription management)
-   **AI Service**: Replit AI Integrations (OpenAI GPT-4o-mini for chatbot, content moderation, insights, and description enhancement)
-   **Analytics Service**: Google Analytics 4
-   **UI Component Libraries**: Radix UI, Tailwind CSS, Lucide React, React Icons
-   **Date Utilities**: Date-fns
-   **Payment UI**: Stripe Elements (@stripe/react-stripe-js, @stripe/stripe-js)
-   **Development Tools**: Vite, esbuild, TypeScript, Drizzle Kit
-   **Object Storage**: Replit Object Storage (for multi-image uploads)

## Recent Updates

### November 3, 2024 - Date Night Package Management UI
- **Admin Panel Enhancement**: Added complete package management UI to admin dashboard
  - New "Date Night Packages" section with full CRUD operations
  - Package creation form with fields: name, description, price (USD), main image URL, additional images (up to 7 via ObjectUploader), activity selection (checkboxes), featured toggle, active toggle, featured until date-time
  - Package listing displays: name, description, price, activity count, image count, featured badge, active/inactive status
  - Edit and delete functionality with confirmation dialogs
  - All mutations properly invalidate both admin and public package caches
- **Backend**: Existing `/api/admin/packages` endpoints now have full frontend UI support
- **Note**: Partnership Tiers section renamed to clarify distinction from Date Night Packages

### November 4, 2024 - Partner Approval Email Notifications
- **Email System Implemented**: Automated email notifications now send when partners are approved
  - Uses Resend API for transactional emails from connect@lovebird.agency
  - Professional HTML email template with Lovebirds branding
  - Includes: approval confirmation, login instructions (Replit Auth), Partner Dashboard link, business details summary, getting started guide
  - Non-blocking: email failures don't prevent approval from succeeding (logged for monitoring)
  - Environment variable: `RESEND_API_KEY` required for email functionality

### November 3, 2024 - Partner Approval Process Documentation
- **Partner Approval Flow**: When admin approves a partner contact:
  1. User account is created/updated with email from contact form, flagged as `isBusiness: true`
  2. Business entity record is created with all business details (name, type, location, website, contact info, description)
  3. Partner contact status changes from "pending" to "approved"
  4. **Email notification sent** to partner with login instructions and dashboard access
  5. Partner gains immediate access to Partner Dashboard at `/partner-dashboard`
- **Partner Dashboard Access**: Approved partners can view/manage:
  - Revenue analytics (total earnings, bookings, active promo codes)
  - Editable business profile (name, type, location, website, contact details, description)
  - All promo codes
  - Complete transaction history

### November 3, 2024 - Location-Aware Empty States
- **Enhanced Empty State Messages**: Improved "no activities found" experience with location-aware messaging
- **Business Partner CTA**: Added prominent call-to-action for businesses to join as partners when no activities are available in user's area
- **Contextual Messaging**: Different messages for filtered results vs. no available activities in area
- **Clear Filters Option**: Added button to quickly clear all filters when no results match
- **Encouraging Tone**: Positive, exciting messaging that we're expanding to their area soon
- **AI Chatbot Scroll Fix**: Fixed scrolling issue where chat window was scrolling the main page instead of chat content

### November 2, 2024 - Legal Documentation
- **Terms of Service**: Comprehensive legal agreement covering user accounts, payments, subscriptions, partner program, user content, intellectual property, disclaimers, and liability
- **Privacy Policy**: Complete privacy documentation covering data collection, usage, sharing, retention, security, user rights (GDPR/CCPA compliant), and contact information
- **Footer Integration**: Added legal document links to all pages via SocialFooter component for easy access
- **Public Routes**: TOS and Privacy Policy accessible at `/terms` and `/privacy` without authentication

### November 2, 2024 - Partner Dashboard Launch
- **Complete Partner Dashboard**: Built comprehensive dashboard for business partners at `/partner-dashboard`
  - Analytics overview: Total revenue, earnings, active promo codes, total bookings
  - Tabbed interface: Business Profile (editable), Promo Codes (view all), Transactions (view history)
  - Security: `isBusiness` middleware protects all partner routes (mirrors `isAdmin` pattern)
  - Navigation: Menu item conditionally shown for business users
- **Backend Partner API**: Five new partner-specific endpoints
  - `GET /api/partner/business` - Get authenticated partner's business entity
  - `GET /api/partner/promo-codes` - Get partner's promo codes
  - `GET /api/partner/transactions` - Get partner's transaction history
  - `GET /api/partner/revenue-stats` - Get revenue statistics
  - `PATCH /api/partner/business` - Update business profile
- **Critical Bug Fix**: Fixed infinite render loop in partner dashboard form initialization using `useEffect`
- **Design**: Professional UI matching admin panel aesthetics with responsive mobile support

### November 2024 - Package Detail Pages & Paid Activities
- **Package Detail Pages**: Created comprehensive package detail view at `/package/:id` with image gallery navigation (up to 7 images), included activities list, wishlist integration, and social sharing
- **Multi-Image Support**: Added `imageUrls` array column to packages table supporting up to 7 images per package
- **Paid Activities (Groupon-style)**: Activities now support individual purchases with `isPaid` boolean and `price` integer (in cents) fields
- **Admin UI Enhancements**: Added payment controls to activity form (isPaid checkbox and price input) with clear UI for managing paid/free activities
- **Package Navigation**: Made package cards clickable to navigate to detail pages
- **Social Sharing**: Enhanced package and wishlist sharing with Facebook, Twitter, Email, SMS, Web Share API, and copy link functionality

### November 2024 - AI Integration Enhancement
- Implemented comprehensive AI features using Replit AI Integrations (OpenAI GPT-4o-mini)
- Added AI chatbot for user assistance with date planning (floating button, conversational interface)
- Created AI content moderation system for admin review of user suggestions (fail-closed security)
- Built AI analytics insights generator for admin dashboard (business intelligence)
- Developed AI description enhancer for admin activity content creation
- Fixed critical React hook error (useAuth now properly scoped within QueryClientProvider)
- All AI features include robust error handling and user-friendly notifications

### November 2024 - Shareable Wishlist Feature
- Implemented shareable wishlist feature allowing users to save and share favorite activities
- Database schema: Added wishlists table with userId, activityId, notes fields and unique index on (userId, activityId)
- Security: Added wishlistShareToken (UUID) to users table for public sharing via unguessable URLs
- API: Created wishlist endpoints with ownership verification on mutations (add, update, delete)
- Public sharing: Share token route `/api/wishlist/share/:shareToken` for public access
- Frontend: WishlistManager component on profile page with share functionality
- Frontend: Public SharedWishlist page at `/wishlist/:shareToken` for viewing shared wishlists
- UI: Added wishlist toggle button on activity detail pages
- Duplicate prevention: Database index and pre-insert checks prevent duplicate entries