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
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  isBusiness: boolean("is_business").default(false).notNull(),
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

// Activities table for date night ideas
export const activities = pgTable("activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  categoryId: varchar("category_id").notNull().references(() => categories.id, { onDelete: 'cascade' }),
  location: varchar("location", { length: 200 }).notNull(),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  imageUrl: varchar("image_url", { length: 500 }),
  imageUrls: text("image_urls").array(),
  priceRange: varchar("price_range", { length: 20 }),
  timeOfDay: varchar("time_of_day", { length: 20 }),
  duration: varchar("duration", { length: 20 }),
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
  imageUrl: varchar("image_url", { length: 500 }),
  activityIds: text("activity_ids").array().notNull(), // Array of activity IDs included in the package
  isActive: boolean("is_active").default(true).notNull(),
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
  status: varchar("status", { length: 50 }).notNull(), // 'pending', 'completed', 'failed'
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

// Relations
export const packagesRelations = relations(packages, ({ many }) => ({
  purchases: many(purchases),
}));

export const purchasesRelations = relations(purchases, ({ one }) => ({
  user: one(users, {
    fields: [purchases.userId],
    references: [users.id],
  }),
  package: one(packages, {
    fields: [purchases.packageId],
    references: [packages.id],
  }),
}));

export const usersRelationsExtended = relations(users, ({ many }) => ({
  favorites: many(favorites),
  reviews: many(reviews),
  purchases: many(purchases),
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

// Relations
export const partnerContactsRelations = relations(partnerContacts, ({ one }) => ({
  user: one(users, {
    fields: [partnerContacts.userId],
    references: [users.id],
  }),
}));

export const businessEntitiesRelations = relations(businessEntities, ({ one }) => ({
  user: one(users, {
    fields: [businessEntities.userId],
    references: [users.id],
  }),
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

export const insertPartnerTransactionSchema = createInsertSchema(partnerTransactions).omit({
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

// Extended types with relations
export type PartnerPromoCodeWithBusiness = PartnerPromoCode & {
  businessEntity: BusinessEntity;
};

export type PartnerTransactionWithDetails = PartnerTransaction & {
  businessEntity: BusinessEntity;
  promoCode: PartnerPromoCode;
};

export type BusinessEntityWithRevenue = BusinessEntity & {
  promoCodes: PartnerPromoCode[];
  totalRevenue: number;
  totalRevenueShare: number;
  transactionCount: number;
};
