CREATE TABLE "activities" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "title" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "category_id" varchar NOT NULL,
        "street" varchar(200),
        "city" varchar(100),
        "state" varchar(2),
        "zip_code" varchar(10),
        "location" varchar(200) NOT NULL,
        "latitude" double precision,
        "longitude" double precision,
        "website" varchar(500),
        "image_url" varchar(500),
        "image_urls" text[],
        "price_range" varchar(20),
        "time_of_day" varchar(20),
        "duration" varchar(20),
        "featured" boolean DEFAULT false NOT NULL,
        "featured_until" timestamp,
        "is_paid" boolean DEFAULT false NOT NULL,
        "price" integer,
        "business_entity_id" varchar,
        "prospect_business_id" varchar,
        "revenue_share_percent" integer,
        "status" varchar(20) DEFAULT 'approved' NOT NULL,
        "submitted_by_user_id" varchar,
        "approved_by_user_id" varchar,
        "published_at" timestamp,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "activity_collections" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "name" varchar(200) NOT NULL,
        "message" text,
        "activity_ids" text[] NOT NULL,
        "share_token" varchar DEFAULT gen_random_uuid(),
        "created_at" timestamp DEFAULT now(),
        CONSTRAINT "activity_collections_share_token_unique" UNIQUE("share_token")
);
--> statement-breakpoint
CREATE TABLE "activity_completions" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "purchase_id" varchar NOT NULL,
        "activity_id" varchar NOT NULL,
        "user_id" varchar NOT NULL,
        "completed_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "activity_purchases" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "activity_id" varchar NOT NULL,
        "buyer_user_id" varchar,
        "purchaser_email" varchar(255) NOT NULL,
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "stripe_session_id" varchar(255),
        "stripe_payment_intent_id" varchar(255),
        "amount" integer NOT NULL,
        "business_entity_id" varchar,
        "vendor_payout_cents" integer,
        "platform_fee_cents" integer,
        "revenue_share_percent" integer,
        "redemption_code" varchar(20),
        "is_redeemed" boolean DEFAULT false NOT NULL,
        "redeemed_at" timestamp,
        "share_token" varchar,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "activity_purchases_redemption_code_unique" UNIQUE("redemption_code")
);
--> statement-breakpoint
CREATE TABLE "badges" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(100) NOT NULL,
        "description" text NOT NULL,
        "icon" varchar(100) NOT NULL,
        "requirement" text NOT NULL,
        "points_reward" integer DEFAULT 0 NOT NULL,
        "rarity" varchar(20) DEFAULT 'common' NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now(),
        CONSTRAINT "badges_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "business_entities" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "business_name" varchar(200) NOT NULL,
        "business_type" varchar(100) NOT NULL,
        "location" varchar(200) NOT NULL,
        "website" varchar(500),
        "description" text,
        "contact_email" varchar(200),
        "contact_phone" varchar(50),
        "is_active" boolean DEFAULT true NOT NULL,
        "partnership_tier_id" varchar,
        "stripe_account_id" varchar(100),
        "stripe_account_status" varchar(50),
        "use_automatic_split" boolean DEFAULT false,
        "default_revenue_share_percent" integer DEFAULT 90,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "business_entities_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "categories" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(100) NOT NULL,
        "description" text,
        "icon" varchar(50) NOT NULL,
        "created_at" timestamp DEFAULT now(),
        CONSTRAINT "categories_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "challenges" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "title" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "type" varchar(50) NOT NULL,
        "requirement_type" varchar(50) NOT NULL,
        "requirement_value" integer NOT NULL,
        "points_reward" integer NOT NULL,
        "badge_id" varchar,
        "start_date" timestamp NOT NULL,
        "end_date" timestamp NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "collection_tips" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "collection_id" varchar NOT NULL,
        "tipping_user_id" varchar,
        "amount_cents" integer NOT NULL,
        "stripe_payment_intent_id" varchar,
        "stripe_checkout_session_id" varchar,
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "completed_dates" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "activity_id" varchar NOT NULL,
        "completed_at" timestamp DEFAULT now(),
        "photo_urls" text[],
        "notes" text,
        "rating" integer,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "couple_streaks" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "current_streak" integer DEFAULT 0 NOT NULL,
        "longest_streak" integer DEFAULT 0 NOT NULL,
        "last_date_at" timestamp,
        "streak_started_at" timestamp,
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "couple_streaks_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "favorites" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "activity_id" varchar NOT NULL,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "gifts" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "price" integer,
        "image_url" varchar(500),
        "affiliate_link" varchar(500),
        "category" varchar(100) NOT NULL,
        "featured" boolean DEFAULT false NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "itineraries" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "title" varchar(200) NOT NULL,
        "description" text,
        "scheduled_date" timestamp,
        "total_budget" integer,
        "total_duration" integer,
        "is_public" boolean DEFAULT false NOT NULL,
        "is_completed" boolean DEFAULT false NOT NULL,
        "completed_at" timestamp,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "itinerary_stops" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "itinerary_id" varchar NOT NULL,
        "activity_id" varchar,
        "custom_title" varchar(200),
        "custom_location" varchar(200),
        "notes" text,
        "estimated_cost" integer,
        "estimated_duration" integer,
        "sort_order" integer NOT NULL,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "mystery_dates" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "itinerary_id" varchar,
        "reveal_date" timestamp with time zone NOT NULL,
        "is_revealed" boolean DEFAULT false NOT NULL,
        "revealed_at" timestamp with time zone,
        "price_range" varchar(20) NOT NULL,
        "vibe" varchar(50),
        "created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "notifications" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "type" varchar(50) NOT NULL,
        "title" varchar(200) NOT NULL,
        "message" text NOT NULL,
        "action_url" varchar(500),
        "is_read" boolean DEFAULT false NOT NULL,
        "read_at" timestamp,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "package_favorites" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "package_id" varchar NOT NULL,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "packages" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "price" integer NOT NULL,
        "business_entity_id" varchar,
        "revenue_share_percent" integer,
        "image_url" varchar(500),
        "image_urls" text[],
        "activity_ids" text[] NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "featured" boolean DEFAULT false NOT NULL,
        "featured_until" timestamp,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_academy_content" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "title" varchar(200) NOT NULL,
        "description" text,
        "content" text NOT NULL,
        "type" varchar(50) NOT NULL,
        "category" varchar(100) NOT NULL,
        "difficulty" varchar(20) DEFAULT 'beginner',
        "estimated_minutes" integer,
        "video_url" varchar(500),
        "thumbnail_url" varchar(500),
        "download_url" varchar(500),
        "required_tier" varchar(100),
        "is_published" boolean DEFAULT false NOT NULL,
        "published_at" timestamp,
        "view_count" integer DEFAULT 0,
        "created_by" varchar,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_academy_progress" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "content_id" varchar NOT NULL,
        "user_id" varchar NOT NULL,
        "is_completed" boolean DEFAULT false NOT NULL,
        "completed_at" timestamp,
        "progress_percent" integer DEFAULT 0,
        "time_spent_minutes" integer DEFAULT 0,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_analytics_events" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "event_type" varchar(100) NOT NULL,
        "event_data" jsonb,
        "user_id" varchar,
        "activity_id" varchar,
        "package_id" varchar,
        "campaign_id" varchar,
        "revenue_amount" integer,
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_announcements" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "title" varchar(200) NOT NULL,
        "content" text NOT NULL,
        "type" varchar(50) NOT NULL,
        "priority" varchar(20) DEFAULT 'normal' NOT NULL,
        "target_tier" varchar(100),
        "action_url" varchar(500),
        "action_text" varchar(100),
        "published_at" timestamp,
        "expires_at" timestamp,
        "is_active" boolean DEFAULT true NOT NULL,
        "created_by" varchar,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_campaigns" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "name" varchar(200) NOT NULL,
        "description" text,
        "type" varchar(50) NOT NULL,
        "discount_percent" integer,
        "discount_amount" integer,
        "min_purchase_amount" integer,
        "max_redemptions" integer,
        "current_redemptions" integer DEFAULT 0,
        "start_date" timestamp NOT NULL,
        "end_date" timestamp NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "activity_ids" text[],
        "package_ids" text[],
        "target_audience" varchar(100),
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_contacts" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_name" varchar(200) NOT NULL,
        "contact_name" varchar(200) NOT NULL,
        "email" varchar(200) NOT NULL,
        "phone" varchar(50),
        "business_type" varchar(100) NOT NULL,
        "location" varchar(200) NOT NULL,
        "website" varchar(500),
        "message" text,
        "selected_tier" varchar(200),
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "user_id" varchar,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_contracts" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "partnership_tier_id" varchar,
        "status" varchar(50) DEFAULT 'active' NOT NULL,
        "start_date" timestamp NOT NULL,
        "end_date" timestamp NOT NULL,
        "auto_renew" boolean DEFAULT true NOT NULL,
        "revenue_share_percent" integer NOT NULL,
        "monthly_fee" integer,
        "terms" text,
        "signed_by" varchar,
        "signed_at" timestamp,
        "renewal_notification_sent" boolean DEFAULT false,
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_documents" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "document_type" varchar(100) NOT NULL,
        "document_url" varchar(500) NOT NULL,
        "file_name" varchar(200) NOT NULL,
        "file_size" integer,
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "reviewed_by" varchar,
        "reviewed_at" timestamp,
        "notes" text,
        "expires_at" timestamp,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_goals" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "goal_type" varchar(50) NOT NULL,
        "target_value" integer NOT NULL,
        "current_value" integer DEFAULT 0,
        "period" varchar(20) NOT NULL,
        "start_date" timestamp NOT NULL,
        "end_date" timestamp NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "is_achieved" boolean DEFAULT false NOT NULL,
        "achieved_at" timestamp,
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_messages" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar,
        "from_user_id" varchar,
        "subject" varchar(200) NOT NULL,
        "message" text NOT NULL,
        "type" varchar(50) NOT NULL,
        "priority" varchar(20) DEFAULT 'normal' NOT NULL,
        "is_read" boolean DEFAULT false NOT NULL,
        "read_at" timestamp,
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_milestones" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "type" varchar(50) NOT NULL,
        "title" varchar(200) NOT NULL,
        "description" text,
        "target_value" integer,
        "current_value" integer DEFAULT 0,
        "is_achieved" boolean DEFAULT false NOT NULL,
        "achieved_at" timestamp,
        "reward_type" varchar(50),
        "reward_value" varchar(200),
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_onboarding_sessions" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "token" varchar(100) NOT NULL,
        "tier_id" varchar NOT NULL,
        "business_name" varchar(200) NOT NULL,
        "contact_name" varchar(200) NOT NULL,
        "contact_email" varchar(200) NOT NULL,
        "contact_phone" varchar(50),
        "business_type" varchar(100) NOT NULL,
        "location" varchar(200) NOT NULL,
        "website" varchar(500),
        "stripe_session_id" varchar(200),
        "user_id" varchar,
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "created_at" timestamp DEFAULT now(),
        "expires_at" timestamp NOT NULL,
        CONSTRAINT "partner_onboarding_sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "partner_payouts" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "purchase_id" varchar,
        "amount" integer NOT NULL,
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "payout_method" varchar(50),
        "payout_date" timestamp,
        "scheduled_date" timestamp,
        "notes" text,
        "metadata" jsonb,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partner_promo_codes" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "code" varchar(20) NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "revenue_share_percent" integer NOT NULL,
        "created_at" timestamp DEFAULT now(),
        "deactivated_at" timestamp,
        CONSTRAINT "partner_promo_codes_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "partner_transactions" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_entity_id" varchar NOT NULL,
        "promo_code_id" varchar NOT NULL,
        "external_transaction_id" varchar(200) NOT NULL,
        "external_order_id" varchar(200),
        "amount" integer NOT NULL,
        "currency" varchar(3) DEFAULT 'USD' NOT NULL,
        "revenue_share_amount" integer NOT NULL,
        "payment_status" varchar(50) DEFAULT 'completed' NOT NULL,
        "pos_system" varchar(50) DEFAULT 'square' NOT NULL,
        "metadata" jsonb,
        "transaction_date" timestamp NOT NULL,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "partnership_tiers" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(100) NOT NULL,
        "slug" varchar(100) NOT NULL,
        "headline" varchar(200) NOT NULL,
        "price_type" varchar(20) NOT NULL,
        "price_amount" integer,
        "billing_period" varchar(20),
        "badge_label" varchar(50),
        "description" text NOT NULL,
        "features" text[] NOT NULL,
        "is_featured" boolean DEFAULT false NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "sort_order" integer DEFAULT 0 NOT NULL,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "partnership_tiers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "points_transactions" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "amount" integer NOT NULL,
        "reason" varchar(200) NOT NULL,
        "related_id" varchar,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "prospect_businesses" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "business_name" varchar(200) NOT NULL,
        "category_id" varchar,
        "address" varchar(300),
        "contact_email" varchar(200),
        "contact_phone" varchar(50),
        "website" varchar(500),
        "outreach_status" varchar(50) DEFAULT 'not_contacted',
        "notes" text,
        "source_url" varchar(500),
        "claim_token" varchar(100),
        "claim_status" varchar(50),
        "claim_initiated_at" timestamp,
        "claimed_by_user_id" varchar,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "prospect_businesses_website_unique" UNIQUE("website")
);
--> statement-breakpoint
CREATE TABLE "purchases" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "package_id" varchar NOT NULL,
        "stripe_payment_intent_id" varchar(255) NOT NULL,
        "amount" integer NOT NULL,
        "business_entity_id" varchar,
        "revenue_share_amount" integer,
        "status" varchar(50) NOT NULL,
        "redemption_code" varchar(20),
        "is_redeemed" boolean DEFAULT false NOT NULL,
        "redeemed_at" timestamp,
        "redeemed_by_business_id" varchar,
        "checklist_token" varchar DEFAULT gen_random_uuid(),
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "purchases_redemption_code_unique" UNIQUE("redemption_code"),
        CONSTRAINT "purchases_checklist_token_unique" UNIQUE("checklist_token")
);
--> statement-breakpoint
CREATE TABLE "referrals" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "referrer_id" varchar NOT NULL,
        "referred_user_id" varchar,
        "referred_email" varchar(200),
        "referral_code" varchar(50) NOT NULL,
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "reward_granted" boolean DEFAULT false NOT NULL,
        "created_at" timestamp DEFAULT now(),
        "completed_at" timestamp,
        CONSTRAINT "referrals_referral_code_unique" UNIQUE("referral_code")
);
--> statement-breakpoint
CREATE TABLE "reviews" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "activity_id" varchar NOT NULL,
        "rating" integer NOT NULL,
        "comment" text,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sessions" (
        "sid" varchar PRIMARY KEY NOT NULL,
        "sess" jsonb NOT NULL,
        "expire" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "stripe_customer_id" varchar(255),
        "stripe_subscription_id" varchar(255),
        "tier" varchar(50) NOT NULL,
        "status" varchar(50) NOT NULL,
        "current_period_start" timestamp,
        "current_period_end" timestamp,
        "cancel_at_period_end" boolean DEFAULT false NOT NULL,
        "created_at" timestamp DEFAULT now(),
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "subscriptions_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "suggestions" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "title" varchar(200) NOT NULL,
        "description" text NOT NULL,
        "location" varchar(200),
        "category" varchar(100),
        "website" varchar(500),
        "status" varchar(50) DEFAULT 'pending' NOT NULL,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tip_settings" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "preset_amounts_cents" integer[] NOT NULL,
        "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_badges" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "badge_id" varchar NOT NULL,
        "earned_at" timestamp DEFAULT now(),
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_challenges" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "challenge_id" varchar NOT NULL,
        "progress" integer DEFAULT 0 NOT NULL,
        "is_completed" boolean DEFAULT false NOT NULL,
        "completed_at" timestamp,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_points" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "total_points" integer DEFAULT 0 NOT NULL,
        "available_points" integer DEFAULT 0 NOT NULL,
        "lifetime_earned" integer DEFAULT 0 NOT NULL,
        "updated_at" timestamp DEFAULT now(),
        CONSTRAINT "user_points_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
-- CREATE TABLE "users" skipped - table already exists with data
-- Only missing constraints will be added via separate ALTER TABLE if needed
--> statement-breakpoint
CREATE TABLE "webhook_events" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "event_id" varchar(200) NOT NULL,
        "event_type" varchar(100) NOT NULL,
        "pos_system" varchar(50) DEFAULT 'square' NOT NULL,
        "payload" jsonb NOT NULL,
        "processed" boolean DEFAULT false NOT NULL,
        "processed_at" timestamp,
        "error_message" text,
        "created_at" timestamp DEFAULT now(),
        CONSTRAINT "webhook_events_event_id_unique" UNIQUE("event_id")
);
--> statement-breakpoint
CREATE TABLE "wishlists" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" varchar NOT NULL,
        "activity_id" varchar,
        "package_id" varchar,
        "notes" text,
        "created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_prospect_business_id_prospect_businesses_id_fk" FOREIGN KEY ("prospect_business_id") REFERENCES "public"."prospect_businesses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_submitted_by_user_id_users_id_fk" FOREIGN KEY ("submitted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_approved_by_user_id_users_id_fk" FOREIGN KEY ("approved_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_collections" ADD CONSTRAINT "activity_collections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_completions" ADD CONSTRAINT "activity_completions_purchase_id_purchases_id_fk" FOREIGN KEY ("purchase_id") REFERENCES "public"."purchases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_completions" ADD CONSTRAINT "activity_completions_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_completions" ADD CONSTRAINT "activity_completions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_purchases" ADD CONSTRAINT "activity_purchases_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_purchases" ADD CONSTRAINT "activity_purchases_buyer_user_id_users_id_fk" FOREIGN KEY ("buyer_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_purchases" ADD CONSTRAINT "activity_purchases_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_entities" ADD CONSTRAINT "business_entities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_entities" ADD CONSTRAINT "business_entities_partnership_tier_id_partnership_tiers_id_fk" FOREIGN KEY ("partnership_tier_id") REFERENCES "public"."partnership_tiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenges" ADD CONSTRAINT "challenges_badge_id_badges_id_fk" FOREIGN KEY ("badge_id") REFERENCES "public"."badges"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_tips" ADD CONSTRAINT "collection_tips_collection_id_activity_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."activity_collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_tips" ADD CONSTRAINT "collection_tips_tipping_user_id_users_id_fk" FOREIGN KEY ("tipping_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "completed_dates" ADD CONSTRAINT "completed_dates_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "completed_dates" ADD CONSTRAINT "completed_dates_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "couple_streaks" ADD CONSTRAINT "couple_streaks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itineraries" ADD CONSTRAINT "itineraries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_stops" ADD CONSTRAINT "itinerary_stops_itinerary_id_itineraries_id_fk" FOREIGN KEY ("itinerary_id") REFERENCES "public"."itineraries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "itinerary_stops" ADD CONSTRAINT "itinerary_stops_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mystery_dates" ADD CONSTRAINT "mystery_dates_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mystery_dates" ADD CONSTRAINT "mystery_dates_itinerary_id_itineraries_id_fk" FOREIGN KEY ("itinerary_id") REFERENCES "public"."itineraries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_favorites" ADD CONSTRAINT "package_favorites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "package_favorites" ADD CONSTRAINT "package_favorites_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_academy_content" ADD CONSTRAINT "partner_academy_content_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_academy_progress" ADD CONSTRAINT "partner_academy_progress_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_academy_progress" ADD CONSTRAINT "partner_academy_progress_content_id_partner_academy_content_id_fk" FOREIGN KEY ("content_id") REFERENCES "public"."partner_academy_content"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_academy_progress" ADD CONSTRAINT "partner_academy_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_analytics_events" ADD CONSTRAINT "partner_analytics_events_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_analytics_events" ADD CONSTRAINT "partner_analytics_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_analytics_events" ADD CONSTRAINT "partner_analytics_events_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_analytics_events" ADD CONSTRAINT "partner_analytics_events_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_analytics_events" ADD CONSTRAINT "partner_analytics_events_campaign_id_partner_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."partner_campaigns"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_announcements" ADD CONSTRAINT "partner_announcements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_campaigns" ADD CONSTRAINT "partner_campaigns_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contracts" ADD CONSTRAINT "partner_contracts_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contracts" ADD CONSTRAINT "partner_contracts_partnership_tier_id_partnership_tiers_id_fk" FOREIGN KEY ("partnership_tier_id") REFERENCES "public"."partnership_tiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_contracts" ADD CONSTRAINT "partner_contracts_signed_by_users_id_fk" FOREIGN KEY ("signed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_documents" ADD CONSTRAINT "partner_documents_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_documents" ADD CONSTRAINT "partner_documents_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_goals" ADD CONSTRAINT "partner_goals_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_messages" ADD CONSTRAINT "partner_messages_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_messages" ADD CONSTRAINT "partner_messages_from_user_id_users_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_milestones" ADD CONSTRAINT "partner_milestones_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_onboarding_sessions" ADD CONSTRAINT "partner_onboarding_sessions_tier_id_partnership_tiers_id_fk" FOREIGN KEY ("tier_id") REFERENCES "public"."partnership_tiers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_onboarding_sessions" ADD CONSTRAINT "partner_onboarding_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_payouts" ADD CONSTRAINT "partner_payouts_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_payouts" ADD CONSTRAINT "partner_payouts_purchase_id_purchases_id_fk" FOREIGN KEY ("purchase_id") REFERENCES "public"."purchases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_promo_codes" ADD CONSTRAINT "partner_promo_codes_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_transactions" ADD CONSTRAINT "partner_transactions_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_transactions" ADD CONSTRAINT "partner_transactions_promo_code_id_partner_promo_codes_id_fk" FOREIGN KEY ("promo_code_id") REFERENCES "public"."partner_promo_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "points_transactions" ADD CONSTRAINT "points_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prospect_businesses" ADD CONSTRAINT "prospect_businesses_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prospect_businesses" ADD CONSTRAINT "prospect_businesses_claimed_by_user_id_users_id_fk" FOREIGN KEY ("claimed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_business_entity_id_business_entities_id_fk" FOREIGN KEY ("business_entity_id") REFERENCES "public"."business_entities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_redeemed_by_business_id_business_entities_id_fk" FOREIGN KEY ("redeemed_by_business_id") REFERENCES "public"."business_entities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referrer_id_users_id_fk" FOREIGN KEY ("referrer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referred_user_id_users_id_fk" FOREIGN KEY ("referred_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "suggestions" ADD CONSTRAINT "suggestions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_badge_id_badges_id_fk" FOREIGN KEY ("badge_id") REFERENCES "public"."badges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_challenges" ADD CONSTRAINT "user_challenges_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_challenges" ADD CONSTRAINT "user_challenges_challenge_id_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_points" ADD CONSTRAINT "user_points_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_package_id_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."packages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "partner_analytics_business_idx" ON "partner_analytics_events" USING btree ("business_entity_id");--> statement-breakpoint
CREATE INDEX "partner_analytics_type_idx" ON "partner_analytics_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "partner_analytics_created_idx" ON "partner_analytics_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "IDX_session_expire" ON "sessions" USING btree ("expire");--> statement-breakpoint
CREATE INDEX "wishlists_user_activity_unique" ON "wishlists" USING btree ("user_id","activity_id");--> statement-breakpoint
CREATE INDEX "wishlists_user_package_unique" ON "wishlists" USING btree ("user_id","package_id");