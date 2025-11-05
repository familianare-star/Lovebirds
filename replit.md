# Lovebirds App

## Overview
Lovebirds is a web application designed to help users discover and manage date night ideas. It offers curated, categorized activities, allows users to save favorites, and provides search functionalities. The application aims to enhance user engagement through gamification, personalized recommendations, and a premium subscription model. An administrative dashboard facilitates content and user management. The project aims to become a leading platform in the romantic and leisure activity discovery space.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend utilizes React with TypeScript, Vite, and shadcn/ui components built on Radix UI, styled with Tailwind CSS. Design principles are inspired by Material Design, Airbnb, and Linear, featuring Inter for body text and Playfair Display for headings. The design is responsive, mobile-first, and supports light/dark modes.

### Technical Implementations
- **Frontend**: Client-side routing with `wouter`, state management via TanStack Query. Features include activity browsing with advanced filtering, location-based sorting, activity detail pages, favorites, premium packages, user suggestions, a personalized quiz, a digital business card, and PWA support. Location search includes debouncing and server-side caching for geocoding.
- **Backend**: Express.js with TypeScript and Node.js using a modular architecture with a service layer and organized routes. RESTful APIs cover authentication, categories, activities, favorites, reviews, packages, payments (Stripe), user suggestions, and AI-powered features. Distance calculations use miles and specific route ordering prevents conflicts.
- **Authentication & Authorization**: Replit Auth using OpenID Connect, Passport.js for session-based authentication, and role-based access control.
- **AI Features**: Integrated Replit AI (OpenAI GPT-4o-mini) for:
  - **AI Chatbot Assistant**: Provides natural language date planning assistance and activity recommendations.
  - **AI Content Moderation**: Moderates user-submitted suggestions.
  - **AI Analytics Insights**: Generates insights for the admin dashboard.
  - **AI Description Enhancer**: Improves activity descriptions.
- **Gamification & Engagement**: Includes a points system, streaks, challenges, achievement badges, and a rewards dashboard.
- **Itinerary Builder**: Allows users to create multi-stop date itineraries.
- **Premium Subscription**: A Stripe-powered tier ($9.99/month) unlocks exclusive features.
- **Referral Program**: Users earn rewards through unique referral codes.
- **Mystery Date Generator**: A premium, AI-powered feature for surprise dates.
- **Push Notifications**: System for reminders and updates.
- **SEO & Analytics**: Dynamic meta tags, Open Graph, Schema.org, and Google Analytics 4.
- **Admin Features**: CRUD for content, filter metadata, user suggestion moderation, CRM, database seeding, payout management, and package management UI.
- **Partner Dashboard**: Dedicated dashboard for business partners with revenue analytics, promo code management, transaction history, and editable profiles. Access requires `isBusiness` flag.
- **Dual Revenue Distribution**: Partners can choose between automatic split payments (Stripe Connect) or manual payouts.
- **Partner Growth Suite**: Comprehensive system with dedicated database schema, backend services, and enhanced analytics dashboard (conversion funnels, benchmarks, traffic, redemption patterns, customer insights, revenue trends). Includes a Campaign Builder, Communication Hub (two-way messaging, announcements), and Milestones & Goals tracking.
- **Redemption System**: Unique redemption codes (LB-XXXXXX) and QR codes generated for package purchases. User purchase history, partner redemption dashboard, Stripe webhook automation, and email confirmations (via Resend) are integrated. Codes are single-use with status tracking.
- **Branded Member Checklist**: Interactive activity completion tracking system for purchased packages. Features public, shareable checklist pages via unique tokens, interactive checkboxes, a progress bar, and completion celebrations. Email delivery of checklist links is integrated.
- **Gift Shop**: Curated romantic gifts with a dual monetization strategy (direct sales/affiliate marketing). Includes an admin CRUD interface for managing gifts and a public storefront with categories and featured items.

### System Design Choices
- **Data Access**: Repository pattern via an `IStorage` interface.
- **UI Component System**: `shadcn/ui` on `Radix UI` primitives with `Tailwind CSS`.
- **Responsive Design**: Mobile-first approach.
- **Geocoding**: OpenStreetMap Nominatim API with memoization caching.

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