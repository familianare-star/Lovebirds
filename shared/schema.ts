// From javascript_log_in_with_replit and javascript_database blueprints
import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
  boolean,
  doublePrecision,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  replitSub: varchar("replit_sub").unique(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  isBusiness: boolean("is_business").default(false).notNull(),
  wishlistShareToken: varchar("wishlist_share_token").unique().default(sql`gen_random_uuid()`),
  isActive: boolean("is_active").default(true).notNull(),
  deactivatedAt: timestamp("deactivated_at", { mode: 'string' }),
  suspendedAt: timestamp("suspended_at", { mode: 'string' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type UserWithStats = User & {
  favoritesCount: number;
  reviewsCount: number;
  suggestionsCount: number;
};

// Schema for updating user profile (users can only update their name)
export const updateUserProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
});

export type UpdateUserProfile = z.infer<typeof updateUserProfileSchema>;

// Categories table for organizing date night ideas
export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description"),
  icon: varchar("icon", { length: 50 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
  createdAt: true,
});

export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;

// Prospect Businesses table for tracking potential partner outreach
export const prospectBusinesses = pgTable("prospect_businesses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessName: varchar("business_name", { length: 200 }).notNull(),
  categoryId: varchar("category_id").references(() => categories.id, { onDelete: 'set null' }),
  address: varchar("address", { length: 300 }),
  contactEmail: varchar("contact_email", { length: 200 }),
  contactPhone: varchar("contact_phone", { length: 50 }),
  website: varchar("website", { length: 500 }).unique(),
  imageUrl: text("image_url"), // Google Places photo URLs can exceed 500 chars when signed
  outreachStatus: varchar("outreach_status", { length: 50 }).default('not_contacted'), // not_contacted, contacted, interested, declined, converted
  notes: text("notes"),
  sourceUrl: varchar("source_url", { length: 500 }), // Where we found this business (Google, Yelp, etc.)
  claimToken: varchar("claim_token", { length: 100 }), // Email verification token for claim flow
  claimStatus: varchar("claim_status", { length: 50 }), // null, pending_verification, verified, failed
  claimInitiatedAt: timestamp("claim_initiated_at", { mode: 'string' }), // When claim process started
  claimedByUserId: varchar("claimed_by_user_id").references(() => users.id, { onDelete: 'set null' }), // User who claimed it
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProspectBusinessSchema = createInsertSchema(prospectBusinesses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProspectBusiness = z.infer<typeof insertProspectBusinessSchema>;
export type ProspectBusiness = typeof prospectBusinesses.$inferSelect;

// Extended type for prospect business with category information
export type ProspectBusinessWithCategory = ProspectBusiness & {
  category: Category | null;
};

// Activities table for date night ideas
export const activities = pgTable("activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  categoryId: varchar("category_id").notNull().references(() => categories.id, { onDelete: 'cascade' }),
  
  // Structured address fields for reliable geocoding
  street: varchar("street", { length: 200 }), // Optional street address
  city: varchar("city", { length: 100 }), // City name (nullable during migration, enforced by app for new activities)
  state: varchar("state", { length: 2 }), // 2-letter state code (nullable during migration, enforced by app for new activities)
  zipCode: varchar("zip_code", { length: 10 }), // Optional ZIP code
  
  // Legacy location field (kept for backwards compatibility and display)
  location: varchar("location", { length: 200 }).notNull(), // Full address string for display
  
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  website: varchar("website", { length: 500 }), // Optional website URL for the activity/venue
  imageUrl: varchar("image_url", { length: 500 }),
  imageUrls: text("image_urls").array(),
  priceRange: varchar("price_range", { length: 20 }),
  timeOfDay: varchar("time_of_day", { length: 20 }),
  duration: varchar("duration", { length: 20 }),
  featured: boolean("featured").default(false).notNull(),
  featuredUntil: timestamp("featured_until", { mode: 'string' }), // When featured status expires
  isPaid: boolean("is_paid").default(false).notNull(), // Whether activity requires payment
  price: integer("price"), // Price in cents (null if free/isPaid=false)
  businessEntityId: varchar("business_entity_id").references(() => businessEntities.id, { onDelete: 'set null' }), // Business that owns/provides this activity
  prospectBusinessId: varchar("prospect_business_id").references(() => prospectBusinesses.id, { onDelete: 'set null' }), // Prospect business for outreach (not yet a partner)
  revenueSharePercent: integer("revenue_share_percent"), // Override business default if set (0-100)
  status: varchar("status", { length: 20 }).default('approved').notNull(), // Workflow status: pending, approved, rejected
  submittedByUserId: varchar("submitted_by_user_id").references(() => users.id, { onDelete: 'set null' }), // Partner who submitted (null for admin-created)
  approvedByUserId: varchar("approved_by_user_id").references(() => users.id, { onDelete: 'set null' }), // Admin who approved/rejected
  publishedAt: timestamp("published_at", { mode: 'string' }), // When activity was published (approved)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activities.$inferSelect;

// Favorites table for user-saved activities
export const favorites = pgTable("favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  activityId: varchar("activity_id").notNull().references(() => activities.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFavoriteSchema = createInsertSchema(favorites).omit({
  id: true,
  createdAt: true,
});

export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;
export type Favorite = typeof favorites.$inferSelect;

// Package Favorites table for user-saved packages
export const packageFavorites = pgTable("package_favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  packageId: varchar("package_id").notNull().references(() => packages.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPackageFavoriteSchema = createInsertSchema(packageFavorites).omit({
  id: true,
  createdAt: true,
});

export type InsertPackageFavorite = z.infer<typeof insertPackageFavoriteSchema>;
export type PackageFavorite = typeof packageFavorites.$inferSelect;

// Wishlists table for shareable user wishlists (supports both activities and packages)
export const wishlists = pgTable("wishlists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  activityId: varchar("activity_id").references(() => activities.id, { onDelete: 'cascade' }),
  packageId: varchar("package_id").references(() => packages.id, { onDelete: 'cascade' }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueUserActivity: index("wishlists_user_activity_unique").on(table.userId, table.activityId),
  uniqueUserPackage: index("wishlists_user_package_unique").on(table.userId, table.packageId),
}));

export const insertWishlistSchema = createInsertSchema(wishlists).omit({
  id: true,
  createdAt: true,
}).refine(
  (data) => (data.activityId && !data.packageId) || (!data.activityId && data.packageId),
  { message: "Either activityId or packageId must be provided, but not both" }
);

export type InsertWishlist = z.infer<typeof insertWishlistSchema>;
export type Wishlist = typeof wishlists.$inferSelect;

// Activity Collections - custom date night collections that can be shared/gifted
export const activityCollections = pgTable("activity_collections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name", { length: 200 }).notNull(),
  message: text("message"), // Optional personal message for gift recipient
  activityIds: text("activity_ids").array().notNull(),
  shareToken: varchar("share_token").unique().default(sql`gen_random_uuid()`),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertActivityCollectionSchema = createInsertSchema(activityCollections).omit({
  id: true,
  shareToken: true,
  createdAt: true,
});

export type InsertActivityCollection = z.infer<typeof insertActivityCollectionSchema>;
export type ActivityCollection = typeof activityCollections.$inferSelect;

// Collection Tips - tips given for collections to support the platform
export const collectionTips = pgTable("collection_tips", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  collectionId: varchar("collection_id").notNull().references(() => activityCollections.id, { onDelete: 'cascade' }),
  tippingUserId: varchar("tipping_user_id").references(() => users.id, { onDelete: 'set null' }),
  amountCents: integer("amount_cents").notNull(),
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  stripeCheckoutSessionId: varchar("stripe_checkout_session_id"),
  status: varchar("status", { length: 50 }).notNull().default('pending'),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCollectionTipSchema = createInsertSchema(collectionTips).omit({
  id: true,
  createdAt: true,
});

export type InsertCollectionTip = z.infer<typeof insertCollectionTipSchema>;
export type CollectionTip = typeof collectionTips.$inferSelect;

// Tip Settings - platform configuration for tip preset amounts
export const tipSettings = pgTable("tip_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  presetAmountsCents: integer("preset_amounts_cents").array().notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTipSettingsSchema = createInsertSchema(tipSettings).omit({
  id: true,
  updatedAt: true,
});

export const updateTipSettingsSchema = z.object({
  presetAmountsCents: z.array(z.number().int().positive()).min(1).max(5),
});

export type InsertTipSettings = z.infer<typeof insertTipSettingsSchema>;
export type UpdateTipSettings = z.infer<typeof updateTipSettingsSchema>;
export type TipSettings = typeof tipSettings.$inferSelect;

// Relations for Drizzle ORM
export const categoriesRelations = relations(categories, ({ many }) => ({
  activities: many(activities),
}));

export const activitiesRelations = relations(activities, ({ one, many }) => ({
  category: one(categories, {
    fields: [activities.categoryId],
    references: [categories.id],
  }),
  favorites: many(favorites),
  reviews: many(reviews),
  wishlists: many(wishlists),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, {
    fields: [favorites.userId],
    references: [users.id],
  }),
  activity: one(activities, {
    fields: [favorites.activityId],
    references: [activities.id],
  }),
}));

export const wishlistsRelations = relations(wishlists, ({ one }) => ({
  user: one(users, {
    fields: [wishlists.userId],
    references: [users.id],
  }),
  activity: one(activities, {
    fields: [wishlists.activityId],
    references: [activities.id],
  }),
  package: one(packages, {
    fields: [wishlists.packageId],
    references: [packages.id],
  }),
}));

// Reviews table for activity ratings and comments
export const reviews = pgTable("reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  activityId: varchar("activity_id").notNull().references(() => activities.id, { onDelete: 'cascade' }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertReviewSchema = createInsertSchema(reviews).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  rating: z.number().min(1).max(5),
});

export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviews.$inferSelect;

// Relations
export const reviewsRelations = relations(reviews, ({ one }) => ({
  user: one(users, {
    fields: [reviews.userId],
    references: [users.id],
  }),
  activity: one(activities, {
    fields: [reviews.activityId],
    references: [activities.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  favorites: many(favorites),
  reviews: many(reviews),
  wishlists: many(wishlists),
}));

// Extended type for activity with category information
export type ActivityWithCategory = Activity & {
  category: Category;
};

// Extended type for review with user information
export type ReviewWithUser = Review & {
  user: Pick<User, 'id' | 'firstName' | 'lastName' | 'profileImageUrl'>;
};

// Packages table for premium activity packages
export const packages = pgTable("packages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(), // Price in cents
  businessEntityId: varchar("business_entity_id").references(() => businessEntities.id, { onDelete: 'set null' }), // Business that owns/provides this package
  revenueSharePercent: integer("revenue_share_percent"), // Override business default if set (0-100)
  imageUrl: varchar("image_url", { length: 500 }),
  imageUrls: text("image_urls").array(), // Array of up to 7 image URLs
  activityIds: text("activity_ids").array().notNull(), // Array of activity IDs included in the package
  isActive: boolean("is_active").default(true).notNull(),
  featured: boolean("featured").default(false).notNull(),
  featuredUntil: timestamp("featured_until", { mode: 'string' }), // When featured status expires
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPackageSchema = createInsertSchema(packages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPackage = z.infer<typeof insertPackageSchema>;
export type Package = typeof packages.$inferSelect;

// Purchases table for tracking user package purchases
export const purchases = pgTable("purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  packageId: varchar("package_id").notNull().references(() => packages.id, { onDelete: 'cascade' }),
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 255 }).notNull(),
  amount: integer("amount").notNull(), // Amount paid in cents
  businessEntityId: varchar("business_entity_id").references(() => businessEntities.id, { onDelete: 'set null' }), // Business that owns the package
  revenueShareAmount: integer("revenue_share_amount"), // Amount owed to business in cents
  status: varchar("status", { length: 50 }).notNull(), // 'pending', 'completed', 'failed'
  redemptionCode: varchar("redemption_code", { length: 20 }).unique(), // Unique code for redemption (e.g., "LB-ABC123")
  isRedeemed: boolean("is_redeemed").default(false).notNull(),
  redeemedAt: timestamp("redeemed_at"),
  redeemedByBusinessId: varchar("redeemed_by_business_id").references(() => businessEntities.id),
  checklistToken: varchar("checklist_token").unique().default(sql`gen_random_uuid()`), // Unique token for shareable checklist
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPurchaseSchema = createInsertSchema(purchases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;
export type Purchase = typeof purchases.$inferSelect;

// Activity Completions table for tracking which activities users have completed
export const activityCompletions = pgTable("activity_completions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  purchaseId: varchar("purchase_id").notNull().references(() => purchases.id, { onDelete: 'cascade' }),
  activityId: varchar("activity_id").notNull().references(() => activities.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  completedAt: timestamp("completed_at").defaultNow(),
});

export const insertActivityCompletionSchema = createInsertSchema(activityCompletions).omit({
  id: true,
  completedAt: true,
});

export type InsertActivityCompletion = z.infer<typeof insertActivityCompletionSchema>;
export type ActivityCompletion = typeof activityCompletions.$inferSelect;

// Activity Purchases table for tracking individual activity purchases from collections
export const activityPurchases = pgTable("activity_purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  activityId: varchar("activity_id").notNull().references(() => activities.id, { onDelete: 'cascade' }),
  buyerUserId: varchar("buyer_user_id").references(() => users.id, { onDelete: 'set null' }), // Nullable for guest purchases
  purchaserEmail: varchar("purchaser_email", { length: 255 }).notNull(), // Email of purchaser
  status: varchar("status", { length: 50 }).notNull().default('pending'), // 'pending', 'paid', 'fulfilled', 'refunded'
  stripeSessionId: varchar("stripe_session_id", { length: 255 }), // Stripe Checkout Session ID
  stripePaymentIntentId: varchar("stripe_payment_intent_id", { length: 255 }), // Stripe Payment Intent ID
  amount: integer("amount").notNull(), // Amount paid in cents
  businessEntityId: varchar("business_entity_id").references(() => businessEntities.id, { onDelete: 'set null' }), // Business that owns the activity
  vendorPayoutCents: integer("vendor_payout_cents"), // Amount owed to business in cents
  platformFeeCents: integer("platform_fee_cents"), // Platform's fee in cents
  revenueSharePercent: integer("revenue_share_percent"), // Revenue share percentage used at purchase time
  redemptionCode: varchar("redemption_code", { length: 20 }).unique(), // Unique code for redemption (e.g., "LB-ABC123")
  isRedeemed: boolean("is_redeemed").default(false).notNull(),
  redeemedAt: timestamp("redeemed_at"),
  shareToken: varchar("share_token"), // Collection share token this purchase came from
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertActivityPurchaseSchema = createInsertSchema(activityPurchases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertActivityPurchase = z.infer<typeof insertActivityPurchaseSchema>;
export type ActivityPurchase = typeof activityPurchases.$inferSelect;

// Gifts table for curated romantic gifts
export const gifts = pgTable("gifts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description").notNull(),
  price: integer("price"), // Price in cents (optional)
  imageUrl: varchar("image_url", { length: 500 }),
  affiliateLink: varchar("affiliate_link", { length: 500 }), // Optional affiliate purchase link
  category: varchar("category", { length: 100 }).notNull(), // e.g., "Jewelry", "Flowers", "Chocolates"
  featured: boolean("featured").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertGiftSchema = createInsertSchema(gifts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertGift = z.infer<typeof insertGiftSchema>;
export type Gift = typeof gifts.$inferSelect;

// Relations
export const packagesRelations = relations(packages, ({ many }) => ({
  purchases: many(purchases),
  packageFavorites: many(packageFavorites),
}));

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
  user: one(users, {
    fields: [purchases.userId],
    references: [users.id],
  }),
  package: one(packages, {
    fields: [purchases.packageId],
    references: [packages.id],
  }),
  redeemedByBusiness: one(businessEntities, {
    fields: [purchases.redeemedByBusinessId],
    references: [businessEntities.id],
  }),
  activityCompletions: many(activityCompletions),
}));

export const activityCompletionsRelations = relations(activityCompletions, ({ one }) => ({
  purchase: one(purchases, {
    fields: [activityCompletions.purchaseId],
    references: [purchases.id],
  }),
  activity: one(activities, {
    fields: [activityCompletions.activityId],
    references: [activities.id],
  }),
  user: one(users, {
    fields: [activityCompletions.userId],
    references: [users.id],
  }),
}));

export const packageFavoritesRelations = relations(packageFavorites, ({ one }) => ({
  user: one(users, {
    fields: [packageFavorites.userId],
    references: [users.id],
  }),
  package: one(packages, {
    fields: [packageFavorites.packageId],
    references: [packages.id],
  }),
}));

export const usersRelationsExtended = relations(users, ({ many }) => ({
  favorites: many(favorites),
  reviews: many(reviews),
  purchases: many(purchases),
  packageFavorites: many(packageFavorites),
}));

// Extended type for purchase with package information
export type PurchaseWithPackage = Purchase & {
  package: Package;
};

// Suggestions table for user feedback and activity suggestions
export const suggestions = pgTable("suggestions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  location: varchar("location", { length: 200 }),
  category: varchar("category", { length: 100 }),
  website: varchar("website", { length: 500 }),
  imageUrl: text("image_url"), // Google Places photo URLs can be very long (800-1200+ chars)
  status: varchar("status", { length: 50 }).default('pending').notNull(), // 'pending', 'reviewed', 'approved', 'rejected'
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertSuggestionSchema = createInsertSchema(suggestions).omit({
  id: true,
  createdAt: true,
  status: true,
});

export type InsertSuggestion = z.infer<typeof insertSuggestionSchema>;
export type Suggestion = typeof suggestions.$inferSelect;

// Relations
export const suggestionsRelations = relations(suggestions, ({ one }) => ({
  user: one(users, {
    fields: [suggestions.userId],
    references: [users.id],
  }),
}));

// Extended type for suggestion with user information
export type SuggestionWithUser = Suggestion & {
  user: Pick<User, 'id' | 'firstName' | 'lastName'>;
};

// Partner contacts table for business partnership inquiries
export const partnerContacts = pgTable("partner_contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessName: varchar("business_name", { length: 200 }).notNull(),
  contactName: varchar("contact_name", { length: 200 }).notNull(),
  email: varchar("email", { length: 200 }).notNull(),
  phone: varchar("phone", { length: 50 }),
  businessType: varchar("business_type", { length: 100 }).notNull(),
  location: varchar("location", { length: 200 }).notNull(),
  website: varchar("website", { length: 500 }),
  message: text("message"),
  selectedTier: varchar("selected_tier", { length: 200 }), // Selected partnership tier name
  status: varchar("status", { length: 50 }).default('pending').notNull(), // 'pending', 'approved', 'rejected'
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }), // Set when converted to business user
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPartnerContactSchema = createInsertSchema(partnerContacts).omit({
  id: true,
  createdAt: true,
  status: true,
  userId: true,
});

export type InsertPartnerContact = z.infer<typeof insertPartnerContactSchema>;
export type PartnerContact = typeof partnerContacts.$inferSelect;

// Business entities table for approved businesses
export const businessEntities = pgTable("business_entities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  businessName: varchar("business_name", { length: 200 }).notNull(),
  businessType: varchar("business_type", { length: 100 }).notNull(),
  location: varchar("location", { length: 200 }).notNull(),
  website: varchar("website", { length: 500 }),
  description: text("description"),
  contactEmail: varchar("contact_email", { length: 200 }),
  contactPhone: varchar("contact_phone", { length: 50 }),
  isActive: boolean("is_active").default(true).notNull(),
  partnershipTierId: varchar("partnership_tier_id").references(() => partnershipTiers.id, { onDelete: 'set null' }),
  stripeAccountId: varchar("stripe_account_id", { length: 100 }), // Stripe Connect account ID
  stripeAccountStatus: varchar("stripe_account_status", { length: 50 }), // 'pending', 'active', 'disabled'
  useAutomaticSplit: boolean("use_automatic_split").default(false), // Toggle for Stripe Connect split payments
  defaultRevenueSharePercent: integer("default_revenue_share_percent").default(90), // Default % business receives (e.g., 90%)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBusinessEntitySchema = createInsertSchema(businessEntities).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBusinessEntity = z.infer<typeof insertBusinessEntitySchema>;
export type BusinessEntity = typeof businessEntities.$inferSelect;

// Schema for updating business profile (partners can only update contact info)
export const updateBusinessProfileSchema = createInsertSchema(businessEntities)
  .partial()
  .pick({
    businessName: true,
    location: true,
    contactEmail: true,
    contactPhone: true,
    website: true,
  })
  .extend({
    businessName: z.string().min(1, "Business name is required").max(200),
    location: z.string().min(1, "Location is required").max(200),
    contactEmail: z.string().email("Invalid email address").max(200).optional().or(z.literal("")),
    contactPhone: z.string().max(50).optional().or(z.literal("")),
    website: z.string()
      .max(500)
      .optional()
      .or(z.literal(""))
      .transform((val) => {
        if (!val || val === "") return "";
        // Auto-prepend https:// if no protocol specified
        if (!val.startsWith("http://") && !val.startsWith("https://")) {
          return `https://${val}`;
        }
        return val;
      })
      .refine((val) => {
        if (!val || val === "") return true;
        try {
          new URL(val);
          return true;
        } catch {
          return false;
        }
      }, { message: "Invalid website URL" }),
  });

export type UpdateBusinessProfile = z.infer<typeof updateBusinessProfileSchema>;

// Relations
export const partnerContactsRelations = relations(partnerContacts, ({ one }) => ({
  user: one(users, {
    fields: [partnerContacts.userId],
    references: [users.id],
  }),
}));

export const businessEntitiesRelations = relations(businessEntities, ({ one, many }) => ({
  user: one(users, {
    fields: [businessEntities.userId],
    references: [users.id],
  }),
  promoCodes: many(partnerPromoCodes),
  transactions: many(partnerTransactions),
  payouts: many(partnerPayouts),
  packages: many(packages),
}));

// Extended type for partner contact with user info
export type PartnerContactWithUser = PartnerContact & {
  user: Pick<User, 'id' | 'email' | 'firstName' | 'lastName'> | null;
};

// Partnership Tiers table for business partnership packages shown on /partners page
export const partnershipTiers = pgTable("partnership_tiers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(), // URL-friendly identifier
  headline: varchar("headline", { length: 200 }).notNull(), // Short tagline
  priceType: varchar("price_type", { length: 20 }).notNull(), // 'flat', 'custom', 'rev_share'
  priceAmount: integer("price_amount"), // Price in cents for flat pricing, null for custom/rev_share
  billingPeriod: varchar("billing_period", { length: 20 }), // 'month', 'year', null for custom/rev_share
  badgeLabel: varchar("badge_label", { length: 50 }), // e.g., 'MOST POPULAR', 'BEST VALUE'
  description: text("description").notNull(),
  features: text("features").array().notNull(), // Array of feature descriptions
  isFeatured: boolean("is_featured").default(false).notNull(), // Highlight in UI
  isActive: boolean("is_active").default(true).notNull(), // Show/hide tier
  sortOrder: integer("sort_order").default(0).notNull(), // Display order
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnershipTierSchema = createInsertSchema(partnershipTiers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  priceType: z.enum(['flat', 'custom', 'rev_share']),
  billingPeriod: z.enum(['month', 'year']).nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
});

export type InsertPartnershipTier = z.infer<typeof insertPartnershipTierSchema>;
export type PartnershipTier = typeof partnershipTiers.$inferSelect;

// Partner onboarding sessions table for multi-step partner signup flow
// Persists data across authentication and payment redirects
export const partnerOnboardingSessions = pgTable("partner_onboarding_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: varchar("token", { length: 100 }).notNull().unique(), // Opaque token for URL params
  tierId: varchar("tier_id").notNull().references(() => partnershipTiers.id, { onDelete: 'cascade' }),
  businessName: varchar("business_name", { length: 200 }).notNull(),
  contactName: varchar("contact_name", { length: 200 }).notNull(),
  contactEmail: varchar("contact_email", { length: 200 }).notNull(),
  contactPhone: varchar("contact_phone", { length: 50 }),
  businessType: varchar("business_type", { length: 100 }).notNull(),
  location: varchar("location", { length: 200 }).notNull(),
  website: varchar("website", { length: 500 }),
  stripeSessionId: varchar("stripe_session_id", { length: 200 }), // Set after checkout creation
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }), // Set after auth or creation
  status: varchar("status", { length: 50 }).default('pending').notNull(), // 'pending', 'checkout_created', 'paid', 'completed'
  createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
  expiresAt: timestamp("expires_at", { mode: 'string' }).notNull(), // Sessions expire after 24 hours
});

export const insertPartnerOnboardingSessionSchema = createInsertSchema(partnerOnboardingSessions).omit({
  id: true,
  createdAt: true,
  status: true,
});

export type InsertPartnerOnboardingSession = z.infer<typeof insertPartnerOnboardingSessionSchema>;
export type PartnerOnboardingSession = typeof partnerOnboardingSessions.$inferSelect;

// Partner Promo Codes table - unique tracking codes for revenue share partners
export const partnerPromoCodes = pgTable("partner_promo_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  code: varchar("code", { length: 20 }).notNull().unique(), // e.g., "LOVEBIRDS-PARTNER-ABC123"
  isActive: boolean("is_active").default(true).notNull(),
  revenueSharePercent: integer("revenue_share_percent").notNull(), // Percentage (e.g., 10 for 10%)
  createdAt: timestamp("created_at").defaultNow(),
  deactivatedAt: timestamp("deactivated_at"),
});

export const insertPartnerPromoCodeSchema = createInsertSchema(partnerPromoCodes).omit({
  id: true,
  createdAt: true,
  deactivatedAt: true,
});

export type InsertPartnerPromoCode = z.infer<typeof insertPartnerPromoCodeSchema>;
export type PartnerPromoCode = typeof partnerPromoCodes.$inferSelect;

// Partner Transactions table - tracks sales from POS systems via webhooks
export const partnerTransactions = pgTable("partner_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  promoCodeId: varchar("promo_code_id").notNull().references(() => partnerPromoCodes.id, { onDelete: 'cascade' }),
  externalTransactionId: varchar("external_transaction_id", { length: 200 }).notNull(), // Square payment ID
  externalOrderId: varchar("external_order_id", { length: 200 }), // Square order ID
  amount: integer("amount").notNull(), // Amount in cents
  currency: varchar("currency", { length: 3 }).default('USD').notNull(),
  revenueShareAmount: integer("revenue_share_amount").notNull(), // Calculated share in cents
  paymentStatus: varchar("payment_status", { length: 50 }).default('completed').notNull(), // 'completed', 'refunded', 'failed'
  posSystem: varchar("pos_system", { length: 50 }).default('square').notNull(), // 'square', 'toast', etc.
  metadata: jsonb("metadata"), // Additional transaction details from webhook
  transactionDate: timestamp("transaction_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPartnerTransactionSchema = createInsertSchema(partnerTransactions, {
  transactionDate: z.coerce.date(),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertPartnerTransaction = z.infer<typeof insertPartnerTransactionSchema>;
export type PartnerTransaction = typeof partnerTransactions.$inferSelect;

// Webhook Events table - track all webhook deliveries for idempotency
export const webhookEvents = pgTable("webhook_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventId: varchar("event_id", { length: 200 }).notNull().unique(), // External event ID from POS
  eventType: varchar("event_type", { length: 100 }).notNull(), // e.g., 'payment.updated'
  posSystem: varchar("pos_system", { length: 50 }).default('square').notNull(),
  payload: jsonb("payload").notNull(), // Full webhook payload
  processed: boolean("processed").default(false).notNull(),
  processedAt: timestamp("processed_at"),
  errorMessage: text("error_message"), // If processing failed
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertWebhookEventSchema = createInsertSchema(webhookEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertWebhookEvent = z.infer<typeof insertWebhookEventSchema>;
export type WebhookEvent = typeof webhookEvents.$inferSelect;

// Partner Payouts table - tracks pending and paid amounts owed to businesses
export const partnerPayouts = pgTable("partner_payouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  purchaseId: varchar("purchase_id").references(() => purchases.id, { onDelete: 'set null' }), // Link to specific purchase if applicable
  amount: integer("amount").notNull(), // Amount owed in cents
  status: varchar("status", { length: 50 }).default('pending').notNull(), // 'pending', 'scheduled', 'paid', 'cancelled'
  payoutMethod: varchar("payout_method", { length: 50 }), // 'bank_transfer', 'stripe_connect', 'check', 'other'
  payoutDate: timestamp("payout_date"), // When payment was made
  scheduledDate: timestamp("scheduled_date"), // When payment is scheduled
  notes: text("notes"), // Admin notes about the payout
  metadata: jsonb("metadata"), // Additional payout details (transaction IDs, etc.)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnerPayoutSchema = createInsertSchema(partnerPayouts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPartnerPayout = z.infer<typeof insertPartnerPayoutSchema>;
export type PartnerPayout = typeof partnerPayouts.$inferSelect;

// Relations
export const partnerPromoCodesRelations = relations(partnerPromoCodes, ({ one, many }) => ({
  businessEntity: one(businessEntities, {
    fields: [partnerPromoCodes.businessEntityId],
    references: [businessEntities.id],
  }),
  transactions: many(partnerTransactions),
}));

export const partnerTransactionsRelations = relations(partnerTransactions, ({ one }) => ({
  businessEntity: one(businessEntities, {
    fields: [partnerTransactions.businessEntityId],
    references: [businessEntities.id],
  }),
  promoCode: one(partnerPromoCodes, {
    fields: [partnerTransactions.promoCodeId],
    references: [partnerPromoCodes.id],
  }),
}));

export const partnerPayoutsRelations = relations(partnerPayouts, ({ one }) => ({
  businessEntity: one(businessEntities, {
    fields: [partnerPayouts.businessEntityId],
    references: [businessEntities.id],
  }),
  purchase: one(purchases, {
    fields: [partnerPayouts.purchaseId],
    references: [purchases.id],
  }),
}));

// Extended types with relations
export type PartnerPromoCodeWithBusiness = PartnerPromoCode & {
  businessEntity: BusinessEntity;
};

export type PartnerTransactionWithDetails = PartnerTransaction & {
  businessEntity: BusinessEntity;
  promoCode: PartnerPromoCode;
};

export type PartnerPayoutWithDetails = PartnerPayout & {
  businessEntity: BusinessEntity;
  purchase?: Purchase | null;
};

export type BusinessEntityWithRevenue = BusinessEntity & {
  promoCodes: PartnerPromoCode[];
  totalRevenue: number;
  totalRevenueShare: number;
  transactionCount: number;
  pendingPayoutAmount?: number;
  totalPaidOut?: number;
};

// Partner Campaigns - marketing campaigns created by businesses
export const partnerCampaigns = pgTable("partner_campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  name: varchar("name", { length: 200 }).notNull(),
  description: text("description"),
  type: varchar("type", { length: 50 }).notNull(), // 'seasonal', 'flash_deal', 'bundle', 'first_time'
  discountPercent: integer("discount_percent"), // 0-100
  discountAmount: integer("discount_amount"), // Fixed discount in cents
  minPurchaseAmount: integer("min_purchase_amount"), // Minimum purchase required in cents
  maxRedemptions: integer("max_redemptions"), // Max times it can be used
  currentRedemptions: integer("current_redemptions").default(0),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  activityIds: text("activity_ids").array(), // Activities included in campaign
  packageIds: text("package_ids").array(), // Packages included in campaign
  targetAudience: varchar("target_audience", { length: 100 }), // 'all', 'new_customers', 'repeat_customers'
  metadata: jsonb("metadata"), // Additional campaign data
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnerCampaignSchema = createInsertSchema(partnerCampaigns, {
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPartnerCampaign = z.infer<typeof insertPartnerCampaignSchema>;
export type PartnerCampaign = typeof partnerCampaigns.$inferSelect;

// Partner Messages - communication between platform and partners
export const partnerMessages = pgTable("partner_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").references(() => businessEntities.id, { onDelete: 'cascade' }), // null = broadcast to all
  fromUserId: varchar("from_user_id").references(() => users.id, { onDelete: 'set null' }), // Admin sending message
  subject: varchar("subject", { length: 200 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // 'announcement', 'support', 'alert', 'tip'
  priority: varchar("priority", { length: 20 }).default('normal').notNull(), // 'low', 'normal', 'high', 'urgent'
  isRead: boolean("is_read").default(false).notNull(),
  readAt: timestamp("read_at"),
  metadata: jsonb("metadata"), // Attachment URLs, action links, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPartnerMessageSchema = createInsertSchema(partnerMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertPartnerMessage = z.infer<typeof insertPartnerMessageSchema>;
export type PartnerMessage = typeof partnerMessages.$inferSelect;

// Partner Milestones - track partner achievements and progress
export const partnerMilestones = pgTable("partner_milestones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  type: varchar("type", { length: 50 }).notNull(), // 'first_sale', 'revenue_100', 'revenue_1000', '100_redemptions', etc.
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  targetValue: integer("target_value"), // Numeric goal (100 sales, $1000 revenue, etc.)
  currentValue: integer("current_value").default(0),
  isAchieved: boolean("is_achieved").default(false).notNull(),
  achievedAt: timestamp("achieved_at"),
  rewardType: varchar("reward_type", { length: 50 }), // 'badge', 'credit', 'tier_upgrade', 'feature_unlock'
  rewardValue: varchar("reward_value", { length: 200 }), // What they get
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPartnerMilestoneSchema = createInsertSchema(partnerMilestones).omit({
  id: true,
  createdAt: true,
});

export type InsertPartnerMilestone = z.infer<typeof insertPartnerMilestoneSchema>;
export type PartnerMilestone = typeof partnerMilestones.$inferSelect;

// Partner Analytics Events - track key partner actions for analytics
export const partnerAnalyticsEvents = pgTable("partner_analytics_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  eventType: varchar("event_type", { length: 100 }).notNull(), // 'page_view', 'activity_view', 'purchase', 'redemption', 'campaign_click'
  eventData: jsonb("event_data"), // Additional event details
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }), // User who triggered event
  activityId: varchar("activity_id").references(() => activities.id, { onDelete: 'set null' }),
  packageId: varchar("package_id").references(() => packages.id, { onDelete: 'set null' }),
  campaignId: varchar("campaign_id").references(() => partnerCampaigns.id, { onDelete: 'set null' }),
  revenueAmount: integer("revenue_amount"), // Revenue generated from this event
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("partner_analytics_business_idx").on(table.businessEntityId),
  index("partner_analytics_type_idx").on(table.eventType),
  index("partner_analytics_created_idx").on(table.createdAt),
]);

export const insertPartnerAnalyticsEventSchema = createInsertSchema(partnerAnalyticsEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertPartnerAnalyticsEvent = z.infer<typeof insertPartnerAnalyticsEventSchema>;
export type PartnerAnalyticsEvent = typeof partnerAnalyticsEvents.$inferSelect;

// Partner Documents - verification documents for onboarding
export const partnerDocuments = pgTable("partner_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  documentType: varchar("document_type", { length: 100 }).notNull(), // 'business_license', 'tax_id', 'insurance', 'contract'
  documentUrl: varchar("document_url", { length: 500 }).notNull(),
  fileName: varchar("file_name", { length: 200 }).notNull(),
  fileSize: integer("file_size"), // Size in bytes
  status: varchar("status", { length: 50 }).default('pending').notNull(), // 'pending', 'approved', 'rejected'
  reviewedBy: varchar("reviewed_by").references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp("reviewed_at"),
  notes: text("notes"), // Admin notes about the document
  expiresAt: timestamp("expires_at"), // For time-limited documents
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnerDocumentSchema = createInsertSchema(partnerDocuments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPartnerDocument = z.infer<typeof insertPartnerDocumentSchema>;
export type PartnerDocument = typeof partnerDocuments.$inferSelect;

// Partner Announcements - platform-wide announcements to all partners
export const partnerAnnouncements = pgTable("partner_announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // 'feature_update', 'policy_change', 'tip', 'promotion'
  priority: varchar("priority", { length: 20 }).default('normal').notNull(), // 'low', 'normal', 'high'
  targetTier: varchar("target_tier", { length: 100 }), // null = all tiers, or specific tier ID
  actionUrl: varchar("action_url", { length: 500 }), // Optional CTA link
  actionText: varchar("action_text", { length: 100 }), // CTA button text
  publishedAt: timestamp("published_at"),
  expiresAt: timestamp("expires_at"), // When to stop showing
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: varchar("created_by").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPartnerAnnouncementSchema = createInsertSchema(partnerAnnouncements).omit({
  id: true,
  createdAt: true,
});

export type InsertPartnerAnnouncement = z.infer<typeof insertPartnerAnnouncementSchema>;
export type PartnerAnnouncement = typeof partnerAnnouncements.$inferSelect;

// Partner Goals - performance targets set by partners
export const partnerGoals = pgTable("partner_goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  goalType: varchar("goal_type", { length: 50 }).notNull(), // 'revenue', 'redemptions', 'new_customers', 'avg_rating'
  targetValue: integer("target_value").notNull(),
  currentValue: integer("current_value").default(0),
  period: varchar("period", { length: 20 }).notNull(), // 'daily', 'weekly', 'monthly', 'quarterly', 'annual'
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  isAchieved: boolean("is_achieved").default(false).notNull(),
  achievedAt: timestamp("achieved_at"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnerGoalSchema = createInsertSchema(partnerGoals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPartnerGoal = z.infer<typeof insertPartnerGoalSchema>;
export type PartnerGoal = typeof partnerGoals.$inferSelect;

// Partner Contracts - track contract renewals and terms
export const partnerContracts = pgTable("partner_contracts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  partnershipTierId: varchar("partnership_tier_id").references(() => partnershipTiers.id, { onDelete: 'set null' }),
  status: varchar("status", { length: 50 }).default('active').notNull(), // 'active', 'pending_renewal', 'expired', 'cancelled'
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  autoRenew: boolean("auto_renew").default(true).notNull(),
  revenueSharePercent: integer("revenue_share_percent").notNull(), // Override or default from tier
  monthlyFee: integer("monthly_fee"), // Monthly fee in cents (if applicable)
  terms: text("terms"), // Contract terms
  signedBy: varchar("signed_by").references(() => users.id, { onDelete: 'set null' }),
  signedAt: timestamp("signed_at"),
  renewalNotificationSent: boolean("renewal_notification_sent").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnerContractSchema = createInsertSchema(partnerContracts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPartnerContract = z.infer<typeof insertPartnerContractSchema>;
export type PartnerContract = typeof partnerContracts.$inferSelect;

// Partner Academy Content - educational resources for partners
export const partnerAcademyContent = pgTable("partner_academy_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  content: text("content").notNull(), // Article content or embed code
  type: varchar("type", { length: 50 }).notNull(), // 'article', 'video', 'webinar', 'guide', 'case_study'
  category: varchar("category", { length: 100 }).notNull(), // 'onboarding', 'marketing', 'analytics', 'best_practices'
  difficulty: varchar("difficulty", { length: 20 }).default('beginner'), // 'beginner', 'intermediate', 'advanced'
  estimatedMinutes: integer("estimated_minutes"), // Time to complete
  videoUrl: varchar("video_url", { length: 500 }),
  thumbnailUrl: varchar("thumbnail_url", { length: 500 }),
  downloadUrl: varchar("download_url", { length: 500 }), // PDF/resource download
  requiredTier: varchar("required_tier", { length: 100 }), // null = all tiers
  isPublished: boolean("is_published").default(false).notNull(),
  publishedAt: timestamp("published_at"),
  viewCount: integer("view_count").default(0),
  createdBy: varchar("created_by").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnerAcademyContentSchema = createInsertSchema(partnerAcademyContent).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPartnerAcademyContent = z.infer<typeof insertPartnerAcademyContentSchema>;
export type PartnerAcademyContent = typeof partnerAcademyContent.$inferSelect;

// Partner Academy Progress - track partner learning progress
export const partnerAcademyProgress = pgTable("partner_academy_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id, { onDelete: 'cascade' }),
  contentId: varchar("content_id").notNull().references(() => partnerAcademyContent.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }), // Who completed it
  isCompleted: boolean("is_completed").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  progressPercent: integer("progress_percent").default(0), // 0-100
  timeSpentMinutes: integer("time_spent_minutes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPartnerAcademyProgressSchema = createInsertSchema(partnerAcademyProgress).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPartnerAcademyProgress = z.infer<typeof insertPartnerAcademyProgressSchema>;
export type PartnerAcademyProgress = typeof partnerAcademyProgress.$inferSelect;

// Completed Dates - track when users complete activities
export const completedDates = pgTable("completed_dates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  activityId: varchar("activity_id").notNull().references(() => activities.id, { onDelete: 'cascade' }),
  completedAt: timestamp("completed_at").defaultNow(),
  photoUrls: text("photo_urls").array(), // Photos from the date
  notes: text("notes"), // User's notes about the experience
  rating: integer("rating"), // Personal rating (1-5)
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCompletedDateSchema = createInsertSchema(completedDates).omit({
  id: true,
  createdAt: true,
});

export type InsertCompletedDate = z.infer<typeof insertCompletedDateSchema>;
export type CompletedDate = typeof completedDates.$inferSelect;

export const completedDatesRelations = relations(completedDates, ({ one }) => ({
  user: one(users, {
    fields: [completedDates.userId],
    references: [users.id],
  }),
  activity: one(activities, {
    fields: [completedDates.activityId],
    references: [activities.id],
  }),
}));

export type CompletedDateWithActivity = CompletedDate & {
  activity: Activity;
};

// Challenges - weekly/monthly date challenges
export const challenges = pgTable("challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // 'weekly', 'monthly', 'special'
  requirementType: varchar("requirement_type", { length: 50 }).notNull(), // 'complete_count', 'category', 'specific_activity'
  requirementValue: integer("requirement_value").notNull(), // Number of dates, or activity ID
  pointsReward: integer("points_reward").notNull(),
  badgeId: varchar("badge_id").references(() => badges.id, { onDelete: 'set null' }), // Optional badge reward
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertChallengeSchema = createInsertSchema(challenges).omit({
  id: true,
  createdAt: true,
});

export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type Challenge = typeof challenges.$inferSelect;

// User Challenges - track user participation in challenges
export const userChallenges = pgTable("user_challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  challengeId: varchar("challenge_id").notNull().references(() => challenges.id, { onDelete: 'cascade' }),
  progress: integer("progress").default(0).notNull(), // Current progress
  isCompleted: boolean("is_completed").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserChallengeSchema = createInsertSchema(userChallenges).omit({
  id: true,
  createdAt: true,
});

export type InsertUserChallenge = z.infer<typeof insertUserChallengeSchema>;
export type UserChallenge = typeof userChallenges.$inferSelect;

export const userChallengesRelations = relations(userChallenges, ({ one }) => ({
  user: one(users, {
    fields: [userChallenges.userId],
    references: [users.id],
  }),
  challenge: one(challenges, {
    fields: [userChallenges.challengeId],
    references: [challenges.id],
  }),
}));

export type UserChallengeWithChallenge = UserChallenge & {
  challenge: Challenge;
};

// Badges - achievement badges
export const badges = pgTable("badges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull().unique(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 100 }).notNull(), // Icon name or emoji
  requirement: text("requirement").notNull(), // Description of how to earn
  pointsReward: integer("points_reward").default(0).notNull(),
  rarity: varchar("rarity", { length: 20 }).default('common').notNull(), // 'common', 'rare', 'epic', 'legendary'
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertBadgeSchema = createInsertSchema(badges).omit({
  id: true,
  createdAt: true,
});

export type InsertBadge = z.infer<typeof insertBadgeSchema>;
export type Badge = typeof badges.$inferSelect;

// User Badges - badges earned by users
export const userBadges = pgTable("user_badges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  badgeId: varchar("badge_id").notNull().references(() => badges.id, { onDelete: 'cascade' }),
  earnedAt: timestamp("earned_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserBadgeSchema = createInsertSchema(userBadges).omit({
  id: true,
  createdAt: true,
  earnedAt: true,
});

export type InsertUserBadge = z.infer<typeof insertUserBadgeSchema>;
export type UserBadge = typeof userBadges.$inferSelect;

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  user: one(users, {
    fields: [userBadges.userId],
    references: [users.id],
  }),
  badge: one(badges, {
    fields: [userBadges.badgeId],
    references: [badges.id],
  }),
}));

export type UserBadgeWithBadge = UserBadge & {
  badge: Badge;
};

// User Points - points system for gamification
export const userPoints = pgTable("user_points", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  totalPoints: integer("total_points").default(0).notNull(),
  availablePoints: integer("available_points").default(0).notNull(), // Points not yet spent
  lifetimeEarned: integer("lifetime_earned").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UserPoints = typeof userPoints.$inferSelect;

// Points Transactions - track all points earned/spent
export const pointsTransactions = pgTable("points_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: integer("amount").notNull(), // Positive for earned, negative for spent
  reason: varchar("reason", { length: 200 }).notNull(), // 'challenge_complete', 'date_complete', 'badge_earned', etc.
  relatedId: varchar("related_id"), // ID of related entity (challenge, badge, etc.)
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPointsTransactionSchema = createInsertSchema(pointsTransactions).omit({
  id: true,
  createdAt: true,
});

export type InsertPointsTransaction = z.infer<typeof insertPointsTransactionSchema>;
export type PointsTransaction = typeof pointsTransactions.$inferSelect;

// Couple Streaks - track consecutive date nights
export const coupleStreaks = pgTable("couple_streaks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  currentStreak: integer("current_streak").default(0).notNull(), // Consecutive weeks with dates
  longestStreak: integer("longest_streak").default(0).notNull(),
  lastDateAt: timestamp("last_date_at"),
  streakStartedAt: timestamp("streak_started_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type CoupleStreak = typeof coupleStreaks.$inferSelect;

// Itineraries - multi-stop date plans
export const itineraries = pgTable("itineraries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  scheduledDate: timestamp("scheduled_date"),
  totalBudget: integer("total_budget"), // Total estimated cost in cents
  totalDuration: integer("total_duration"), // Total minutes
  isPublic: boolean("is_public").default(false).notNull(), // Share with community
  isCompleted: boolean("is_completed").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertItinerarySchema = createInsertSchema(itineraries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertItinerary = z.infer<typeof insertItinerarySchema>;
export type Itinerary = typeof itineraries.$inferSelect;

// Itinerary Stops - individual activities in an itinerary
export const itineraryStops = pgTable("itinerary_stops", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itineraryId: varchar("itinerary_id").notNull().references(() => itineraries.id, { onDelete: 'cascade' }),
  activityId: varchar("activity_id").references(() => activities.id, { onDelete: 'set null' }), // Can be null for custom stops
  customTitle: varchar("custom_title", { length: 200 }), // For non-activity stops
  customLocation: varchar("custom_location", { length: 200 }),
  notes: text("notes"),
  estimatedCost: integer("estimated_cost"), // In cents
  estimatedDuration: integer("estimated_duration"), // In minutes
  sortOrder: integer("sort_order").notNull(), // Display order
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertItineraryStopSchema = createInsertSchema(itineraryStops).omit({
  id: true,
  createdAt: true,
});

export type InsertItineraryStop = z.infer<typeof insertItineraryStopSchema>;
export type ItineraryStop = typeof itineraryStops.$inferSelect;

export const itinerariesRelations = relations(itineraries, ({ one, many }) => ({
  user: one(users, {
    fields: [itineraries.userId],
    references: [users.id],
  }),
  stops: many(itineraryStops),
}));

export const itineraryStopsRelations = relations(itineraryStops, ({ one }) => ({
  itinerary: one(itineraries, {
    fields: [itineraryStops.itineraryId],
    references: [itineraries.id],
  }),
  activity: one(activities, {
    fields: [itineraryStops.activityId],
    references: [activities.id],
  }),
}));

export type ItineraryWithStops = Itinerary & {
  stops: (ItineraryStop & { activity?: Activity })[];
};

// Subscriptions - premium user subscriptions
export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  tier: varchar("tier", { length: 50 }).notNull(), // 'free', 'premium'
  status: varchar("status", { length: 50 }).notNull(), // 'active', 'canceled', 'past_due'
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptions.$inferSelect;

// Referrals - referral program tracking
export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerId: varchar("referrer_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  referredUserId: varchar("referred_user_id").references(() => users.id, { onDelete: 'set null' }),
  referredEmail: varchar("referred_email", { length: 200 }), // Email before signup
  referralCode: varchar("referral_code", { length: 50 }).notNull().unique(),
  status: varchar("status", { length: 50 }).default('pending').notNull(), // 'pending', 'completed', 'rewarded'
  rewardGranted: boolean("reward_granted").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"), // When referred user signed up
});

export const insertReferralSchema = createInsertSchema(referrals).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export type InsertReferral = z.infer<typeof insertReferralSchema>;
export type Referral = typeof referrals.$inferSelect;

export const referralsRelations = relations(referrals, ({ one }) => ({
  referrer: one(users, {
    fields: [referrals.referrerId],
    references: [users.id],
  }),
  referredUser: one(users, {
    fields: [referrals.referredUserId],
    references: [users.id],
  }),
}));

// Mystery Dates - surprise date generator
export const mysteryDates = pgTable("mystery_dates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  itineraryId: varchar("itinerary_id").references(() => itineraries.id, { onDelete: 'cascade' }),
  revealDate: timestamp("reveal_date", { withTimezone: true, mode: 'string' }).notNull(), // When to reveal the mystery
  isRevealed: boolean("is_revealed").default(false).notNull(),
  revealedAt: timestamp("revealed_at", { withTimezone: true, mode: 'string' }),
  priceRange: varchar("price_range", { length: 20 }).notNull(), // '$20', '$50', '$100+'
  vibe: varchar("vibe", { length: 50 }), // e.g., 'romantic', 'adventurous', 'relaxing'
  createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const insertMysteryDateSchema = createInsertSchema(mysteryDates, {
  revealDate: z.string(),
}).omit({
  id: true,
  createdAt: true,
  revealedAt: true,
});

export type InsertMysteryDate = z.infer<typeof insertMysteryDateSchema>;
export type MysteryDate = typeof mysteryDates.$inferSelect;

export const mysteryDatesRelations = relations(mysteryDates, ({ one }) => ({
  user: one(users, {
    fields: [mysteryDates.userId],
    references: [users.id],
  }),
  itinerary: one(itineraries, {
    fields: [mysteryDates.itineraryId],
    references: [itineraries.id],
  }),
}));

// Notifications - push notification system
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: varchar("type", { length: 50 }).notNull(), // 'challenge', 'streak', 'badge', 'mystery_reveal', 'reminder'
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  actionUrl: varchar("action_url", { length: 500 }), // Link to related content
  isRead: boolean("is_read").default(false).notNull(),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  readAt: true,
});

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Places Ingestion Jobs - track batch imports from Google Places API
export const ingestionJobs = pgTable("ingestion_jobs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cityName: varchar("city_name", { length: 100 }).notNull(),
  cityState: varchar("city_state", { length: 2 }).notNull(),
  categoryId: varchar("category_id").notNull().references(() => categories.id, { onDelete: 'cascade' }),
  status: varchar("status", { length: 20 }).default('pending').notNull(), // pending, processing, completed, failed
  totalResults: integer("total_results").default(0),
  successCount: integer("success_count").default(0),
  failureCount: integer("failure_count").default(0),
  retryCount: integer("retry_count").default(0),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at", { mode: 'string' }),
  completedAt: timestamp("completed_at", { mode: 'string' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_ingestion_jobs_status").on(table.status),
  index("idx_ingestion_jobs_category").on(table.categoryId),
  uniqueIndex("idx_ingestion_jobs_city_category_unique").on(table.cityName, table.cityState, table.categoryId),
]);

export const insertIngestionJobSchema = createInsertSchema(ingestionJobs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertIngestionJob = z.infer<typeof insertIngestionJobSchema>;
export type IngestionJob = typeof ingestionJobs.$inferSelect;

// Ingestion Results - individual places fetched during ingestion
export const ingestionResults = pgTable("ingestion_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  jobId: varchar("job_id").notNull().references(() => ingestionJobs.id, { onDelete: 'cascade' }),
  placeId: varchar("place_id", { length: 200 }).notNull(), // Google Places ID for deduplication
  placeName: varchar("place_name", { length: 300 }).notNull(),
  formattedAddress: varchar("formatted_address", { length: 500 }),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  websiteUrl: text("website_url"),
  phoneNumber: varchar("phone_number", { length: 50 }),
  rating: doublePrecision("rating"),
  userRatingCount: integer("user_rating_count"),
  photoUrls: text("photo_urls").array(),
  placeTypes: text("place_types").array(),
  editorialSummary: text("editorial_summary"),
  status: varchar("status", { length: 20 }).default('pending').notNull(), // pending, imported, skipped, duplicate
  activityId: varchar("activity_id").references(() => activities.id, { onDelete: 'set null' }), // If converted to activity
  skipReason: text("skip_reason"), // Why this was skipped (duplicate, missing data, etc.)
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_ingestion_results_job").on(table.jobId),
  index("idx_ingestion_results_place_id").on(table.placeId),
  index("idx_ingestion_results_status").on(table.status),
]);

export const insertIngestionResultSchema = createInsertSchema(ingestionResults).omit({
  id: true,
  createdAt: true,
});

export type InsertIngestionResult = z.infer<typeof insertIngestionResultSchema>;
export type IngestionResult = typeof ingestionResults.$inferSelect;

export type IngestionJobWithCategory = IngestionJob & {
  category: Category;
  resultsCount?: number;
};

// Activity Reports - for reporting expired, abuse, or other issues
export const activityReports = pgTable("activity_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  activityId: varchar("activity_id").notNull().references(() => activities.id, { onDelete: 'cascade' }),
  reportType: varchar("report_type", { length: 50 }).notNull(), // 'expired', 'abuse', 'incorrect_info', 'other'
  description: text("description"),
  status: varchar("status", { length: 20 }).default('pending').notNull(), // pending, reviewed, resolved
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_activity_reports_activity").on(table.activityId),
  index("idx_activity_reports_status").on(table.status),
]);

export const insertActivityReportSchema = createInsertSchema(activityReports).omit({
  id: true,
  status: true,
  createdAt: true,
}).extend({
  reportType: z.enum(['expired', 'abuse', 'incorrect_info', 'other']),
  description: z.string().max(1000).optional(),
});

export type InsertActivityReport = z.infer<typeof insertActivityReportSchema>;
export type ActivityReport = typeof activityReports.$inferSelect;

export type ActivityReportWithActivity = ActivityReport & {
  activity: ActivityWithCategory;
  user: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
};
