# Lovebirds App

## Overview
Lovebirds is a web application designed to help users discover and manage date night ideas. It offers curated, categorized activities, allows users to save favorites, and provides search functionalities. The platform aims to enhance user engagement through gamification, personalized recommendations, and a premium subscription model, with an administrative dashboard for content and user management. The project's ambition is to become a leading platform for romantic and leisure activity discovery.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend is built with React, TypeScript, Vite, and uses `shadcn/ui` components based on Radix UI, styled with Tailwind CSS. Design principles are inspired by Material Design, Airbnb, and Linear, utilizing Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query. Features include activity browsing with filtering, location-based sorting, activity detail pages, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support.
- **Backend**: Express.js with TypeScript and Node.js, featuring a modular architecture with a service layer and RESTful APIs for various functionalities.
- **Authentication & Authorization**: Replit Auth (OpenID Connect), Passport.js for session-based authentication, role-based access control, and an automatic database migration system for OAuth subject ID mismatches.
- **AI Features**: Integration with Replit AI (OpenAI GPT-4o-mini) for an AI Chatbot Assistant, AI Content Moderation, AI Analytics Insights, and an AI Description Enhancer.
- **Gamification & Engagement**: Implements a points system, streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Enables users to create multi-stop date itineraries.
- **Premium Subscription**: Stripe-powered tier unlocking exclusive features, free until February 1, 2026.
- **Referral Program**: Rewards users for referrals via unique codes.
- **Mystery Date Generator**: A premium, AI-powered feature for surprise, multi-stop date itineraries.
- **Surprise Date Ideas**: Free, simplified random date suggestions filterable by budget and category.
- **Push Notifications**: System for reminders and updates.
- **SEO & Analytics**: Dynamic meta tags, Open Graph, Schema.org, and Google Analytics 4.
- **Admin Features**: CRUD operations for content, filter metadata, user suggestion moderation, CRM, database seeding, payout management, package management UI, and prospect outreach management for tracking partnership campaigns. Includes converting user suggestions into prospect businesses.
- **Simplified Partner Program**: Streamlined system with three tiers (Basic, Professional, Enterprise), supporting Stripe checkout and a contact form for commission-based partnerships.
- **Combined Partner Onboarding Flow**: Allows direct partner account creation with tokenized sessions and auto-login post-payment verification.
- **Partner Dashboard**: Comprehensive dashboard with Stripe Connect integration for automatic payment splitting, revenue tracking, and business profile management.
- **Partner Activity Approval Workflow**: Partners submit activities for admin review and approval.
- **Stripe Connect Automation**: Facilitates automatic payment splitting (90% to partner, 10% platform) upon Stripe Connect verification.
- **Email-Based Communication**: Uses Resend for partner communications.
- **Revenue Share Configuration**: Default 90% revenue share for partners, configurable.
- **Dual Payment Model**: Supports automatic Stripe Connect splits and manual payouts.
- **Admin Payout Management**: Interface for managing manual payouts.
- **Redemption System**: Unique redemption codes (LB-XXXXXX) and QR codes for package purchases, integrated with Stripe webhooks and email confirmations.
- **Branded Member Checklist**: Interactive, shareable checklist system for purchased packages.
- **Gift Shop**: Curated romantic gifts with admin CRUD interface.
- **Social Media Sharing Campaign**: Integrated Instagram marketing campaign prompts in emails and frontend CTAs.
- **Activity Collections**: Users can create shareable collections of activities. Individual paid activities can be purchased by recipients with automatic revenue sharing via Stripe Connect or manual payouts.
- **Feature Flags System**: Centralized configuration (`shared/featureFlags.ts`) for toggling features.
- **Structured Address Fields**: Activities table includes structured address fields (street, city, state, zip_code) with nullable location that auto-computes, improving data integrity and geocoding.
- **Google Places Photo Integration**: Server-side service for fetching and importing Google Places business photos with secure proxy and attribution handling.

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS`.
- **Responsive Design**: Mobile-first approach.
- **Geocoding**: OpenStreetMap Nominatim API with memoization caching, used for all Cincinnati activities.
- **Location-Based Sorting**: Activities sorted by distance from user location (closest first), with featured badges not affecting sort order.
- **Timestamp Handling**: All timestamp columns use `{ mode: 'string' }` in Drizzle schema for consistency and ISO string serialization.

## External Dependencies

-   **Authentication Service**: Replit Auth
-   **Database Service**: Neon Serverless PostgreSQL
-   **ORM**: Drizzle ORM
-   **Payment Service**: Stripe
-   **AI Service**: Replit AI Integrations (OpenAI GPT-4o-mini)
-   **Analytics Service**: Google Analytics 4
-   **Google Places API**: Business search and photo fetching
-   **UI Component Libraries**: Radix UI, Tailwind CSS, Lucide React, React Icons
-   **Date Utilities**: Date-fns
-   **Payment UI**: Stripe Elements
-   **Development Tools**: Vite, esbuild, TypeScript, Drizzle Kit
-   **Object Storage**: Replit Object Storage
-   **Email Service**: Resend