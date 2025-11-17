# Lovebirds App

## Overview
Lovebirds is a web application for discovering and managing date night ideas. It provides curated, categorized activities, allows users to save favorites, and offers search functionalities. The application aims to boost user engagement through gamification, personalized recommendations, and a premium subscription model. An administrative dashboard supports content and user management. The project seeks to become a leading platform for romantic and leisure activity discovery, focusing on local activities.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend uses React with TypeScript, Vite, and shadcn/ui components built on Radix UI, styled with Tailwind CSS. Design principles draw inspiration from Material Design, Airbnb, and Linear, utilizing Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query. Features include activity browsing with filtering, location-based sorting, activity detail pages, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support.
- **Backend**: Express.js with TypeScript and Node.js, featuring a modular architecture with a service layer. RESTful APIs manage authentication, categories, activities, favorites, reviews, packages, payments, user suggestions, and AI-powered functionalities.
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication, and role-based access control.
- **AI Features**: Integration with Replit AI (OpenAI GPT-4o-mini) for an AI Chatbot Assistant, AI Content Moderation, AI Analytics Insights, an AI Description Enhancer, and a Surprise Date Generator.
- **Gamification & Engagement**: Includes a points system, streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Allows users to create multi-stop date itineraries.
- **Premium Subscription**: A Stripe-powered tier unlocks exclusive features.
- **Referral Program**: Users earn rewards through unique referral codes.
- **Surprise Date Generator**: A free AI-powered feature that provides instant date suggestions (3-5 activities) based on budget and vibe preferences. Uses GPT-4o-mini with fallback to deterministic selection if AI fails. Simpler alternative to the Mystery Date Generator (which remains in codebase but hidden).
- **Push Notifications**: System for reminders and updates.
- **SEO & Analytics**: Dynamic meta tags, Open Graph, Schema.org, and Google Analytics 4.
- **Admin Features**: CRUD operations for content, filter metadata, user suggestion moderation, CRM, database seeding, payout management, package management UI, prospect outreach management, and activity approval workflow for partners.
  - **Prospect Outreach Management**: Admin UI for managing outreach to businesses, tracking status through a pipeline (not_contacted → contacted → interested → declined → converted), with filtering, search, notes, and activity linking. Supports converting user suggestions into prospects.
  - **Image Management**: Admin tools for fetching and importing photos from Google Places, including attribution display. Features a batch image sync system that automatically updates all activity images from Google Places with rate limiting (4 photos/sec, 500ms between activities), error handling with retry logic, and resumable operations. Tracks sync status (synced, failed, not_found, skipped), image source (google_places, manual, upload), and last sync timestamp for each activity.
- **Partner Program**: Streamlined system with three tiers (Basic, Professional, Enterprise), supporting immediate Stripe checkout for paid tiers and a contact form for commission-based partnerships. Features a combined partner onboarding flow and a comprehensive partner dashboard with Stripe Connect integration for automatic payment splitting, revenue tracking, and activity submission.
- **Stripe Connect Automation**: Facilitates automatic payment splitting (90% to partner, 10% platform) upon successful Stripe Connect verification. Supports individual activity purchases with revenue sharing.
- **Email-Based Communication**: Uses Resend for partner communications. Includes social sharing CTAs in transactional emails and on the frontend.
- **Redemption System**: Unique redemption codes and QR codes generated for package purchases, integrated with Stripe webhooks and email confirmations.
- **Branded Member Checklist**: Interactive, shareable checklist system for purchased packages.
- **Gift Shop**: Curated romantic gifts with admin CRUD interface and public storefront.
- **Activity Collections**: Users can create shareable collections of activities. Free activities are immediately accessible, while paid activities can be purchased individually by recipients with automatic revenue sharing.
- **Feature Flags System**: Centralized configuration for toggling features across frontend and backend.

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS`.
- **Responsive Design**: Mobile-first approach.
- **Geocoding**: OpenStreetMap Nominatim API with memoization caching, providing latitude/longitude coordinates for activities.
- **Location-Based Sorting**: Activities are sorted by distance from the user's location (closest first), with featured badges displayed but not affecting sort order.
- **Structured Address Fields**: Activities include structured address fields (street, city, state, zip_code) with auto-computed display location and robust geocoding.
- **Timestamp Handling**: All timestamp columns use `{ mode: 'string' }` in Drizzle schema for consistency and ISO string serialization.
- **Database Configuration**: Dual-environment database support that automatically detects development (DATABASE_URL env var) vs production (/tmp/replitdb file or DATABASE_URL env var). Includes automatic database schema initialization on first deployment using drizzle-kit push when tables don't exist, enabling zero-config production deployments.

## External Dependencies

-   **Authentication Service**: Replit Auth
-   **Database Service**: Neon Serverless PostgreSQL
-   **ORM**: Drizzle ORM
-   **Payment Service**: Stripe
-   **AI Service**: Replit AI Integrations (OpenAI GPT-4o-mini)
-   **Analytics Service**: Google Analytics 4
-   **UI Component Libraries**: Radix UI, Tailwind CSS, Lucide React, React Icons
-   **Date Utilities**: Date-fns
-   **Object Storage**: Replit Object Storage
-   **Email Service**: Resend
-   **Geocoding Service**: OpenStreetMap Nominatim API
-   **Places API**: Google Places API