import {
  pgTable,
  serial,
  varchar,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
  numeric,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import type {
  AchievementType,
  ActivityStatus,
  PackageStatus,
  PartnerStatus,
  PartnerTier,
  PriceRange,
  ProspectSource,
  ProspectStatus,
  RedemptionStatus,
  SuggestionStatus,
  UserRole,
} from './types';

const stringTimestamp = (name: string) =>
  timestamp(name, { mode: 'string', withTimezone: false }).default(
    sql`CURRENT_TIMESTAMP`,
  );

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    email: varchar('email', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }),
    role: varchar('role', { length: 50 }).$type<UserRole>().notNull().default('user'),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    quizResults: jsonb('quiz_results').$type<Record<string, unknown>>().default({}),
    points: integer('points').notNull().default(0),
    streak: integer('streak').notNull().default(0),
    lastActiveDate: timestamp('last_active_date', {
      mode: 'string',
      withTimezone: false,
    }),
    isPremium: boolean('is_premium').notNull().default(false),
    premiumExpiresAt: timestamp('premium_expires_at', {
      mode: 'string',
      withTimezone: false,
    }),
  },
  table => ({
    emailUnique: uniqueIndex('users_email_unique').on(table.email),
  }),
);

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    description: text('description'),
    iconName: varchar('icon_name', { length: 50 }),
    color: varchar('color', { length: 7 }),
  },
  table => ({
    nameUnique: uniqueIndex('categories_name_unique').on(table.name),
    slugUnique: uniqueIndex('categories_slug_unique').on(table.slug),
  }),
);

export const activities = pgTable(
  'activities',
  {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description').notNull(),
    category: varchar('category', { length: 100 }).notNull(),
    location: varchar('location', { length: 255 }).notNull(),
    address: text('address'),
    city: varchar('city', { length: 100 }),
    state: varchar('state', { length: 50 }),
    zipCode: varchar('zip_code', { length: 20 }),
    latitude: numeric('latitude', { precision: 10, scale: 8 }),
    longitude: numeric('longitude', { precision: 11, scale: 8 }),
    imageUrl: text('image_url').notNull(),
    priceRange: varchar('price_range', { length: 10 }).$type<PriceRange>(),
    duration: varchar('duration', { length: 50 }),
    bestTimeToGo: varchar('best_time_to_go', { length: 100 }),
    isPremium: boolean('is_premium').notNull().default(false),
    status: varchar('status', { length: 20 }).$type<ActivityStatus>().notNull().default('pending'),
    websiteUrl: text('website_url'),
    phoneNumber: varchar('phone_number', { length: 20 }),
    tags: text('tags').array(),
    aiEnhanced: boolean('ai_enhanced').notNull().default(false),
    partnerBusinessId: integer('partner_business_id'),
    createdAt: stringTimestamp('created_at'),
    publishedAt: timestamp('published_at', { mode: 'string', withTimezone: false }),
  },
  table => ({
    statusIdx: index('idx_activities_status').on(table.status),
    categoryStatusIdx: index('idx_activities_category_status').on(table.category, table.status),
    statusCreatedIdx: index('idx_activities_status_created_at').on(table.status, table.createdAt),
    publishedIdx: index('idx_activities_published_at').on(table.publishedAt),
  }),
);

export const favorites = pgTable(
  'favorites',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),
    activityId: integer('activity_id').notNull(),
    createdAt: stringTimestamp('created_at'),
  },
  table => ({
    userActivityUnique: uniqueIndex('favorites_user_activity_unique').on(
      table.userId,
      table.activityId,
    ),
    userActivityIdx: index('idx_favorites_user_activity').on(table.userId, table.activityId),
  }),
);

export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),
    activityId: integer('activity_id').notNull(),
    rating: integer('rating').notNull(),
    comment: text('comment'),
    createdAt: stringTimestamp('created_at'),
  },
  table => ({
    activityCreatedIdx: index('idx_reviews_activity_created_at').on(table.activityId, table.createdAt),
  }),
);

export const packagesTable = pgTable(
  'packages',
  {
    id: serial('id').primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description').notNull(),
    price: numeric('price', { precision: 10, scale: 2 }).notNull(),
    imageUrl: text('image_url').notNull(),
    activityIds: integer('activity_ids').array(),
    status: varchar('status', { length: 20 }).$type<PackageStatus>().notNull().default('inactive'),
    stripeProductId: varchar('stripe_product_id', { length: 255 }),
    stripePriceId: varchar('stripe_price_id', { length: 255 }),
    maxRedemptions: integer('max_redemptions'),
    validUntil: timestamp('valid_until', { mode: 'string', withTimezone: false }),
  },
);

export const redemptions = pgTable(
  'redemptions',
  {
    id: serial('id').primaryKey(),
    packageId: integer('package_id').notNull(),
    userId: integer('user_id').notNull(),
    purchaseId: varchar('purchase_id', { length: 255 }),
    redemptionCode: varchar('redemption_code', { length: 50 }).notNull(),
    qrCodeUrl: text('qr_code_url'),
    status: varchar('status', { length: 20 }).$type<RedemptionStatus>().notNull().default('active'),
    redeemedAt: timestamp('redeemed_at', { mode: 'string', withTimezone: false }),
    createdAt: stringTimestamp('created_at'),
  },
  table => ({
    redemptionCodeUnique: uniqueIndex('redemptions_code_unique').on(table.redemptionCode),
  }),
);

export const partnerBusinesses = pgTable(
  'partner_businesses',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    websiteUrl: text('website_url'),
    phoneNumber: varchar('phone_number', { length: 20 }),
    address: text('address'),
    tier: varchar('tier', { length: 20 }).$type<PartnerTier>().notNull().default('basic'),
    stripeAccountId: varchar('stripe_account_id', { length: 255 }),
    userId: integer('user_id').notNull(),
    commissionRate: numeric('commission_rate', { precision: 5, scale: 2 }).notNull().default('15.00'),
    status: varchar('status', { length: 20 }).$type<PartnerStatus>().notNull().default('pending'),
    createdAt: stringTimestamp('created_at'),
  },
  table => ({
    emailUnique: uniqueIndex('partner_businesses_email_unique').on(table.email),
    stripeAccountUnique: uniqueIndex('partner_businesses_stripe_account_unique').on(
      table.stripeAccountId,
    ),
  }),
);

export const prospectBusinesses = pgTable(
  'prospect_businesses',
  {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    websiteUrl: text('website_url'),
    email: varchar('email', { length: 255 }),
    phoneNumber: varchar('phone_number', { length: 20 }),
    address: text('address'),
    source: varchar('source', { length: 50 }).$type<ProspectSource>().notNull().default('manual'),
    status: varchar('status', { length: 20 }).$type<ProspectStatus>().notNull().default('new'),
    claimedAt: timestamp('claimed_at', { mode: 'string', withTimezone: false }),
    verificationToken: varchar('verification_token', { length: 255 }),
    notes: text('notes'),
    createdAt: stringTimestamp('created_at'),
  },
  table => ({
    websiteUnique: uniqueIndex('prospect_businesses_website_unique').on(table.websiteUrl),
  }),
);

export const userSuggestions = pgTable(
  'user_suggestions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description').notNull(),
    location: varchar('location', { length: 255 }),
    category: varchar('category', { length: 100 }),
    status: varchar('status', { length: 20 }).$type<SuggestionStatus>().notNull().default('pending'),
    moderationNotes: text('moderation_notes'),
    createdAt: stringTimestamp('created_at'),
  },
);

export const achievements = pgTable(
  'achievements',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),
    type: varchar('type', { length: 50 }).$type<AchievementType>().notNull(),
    earnedAt: stringTimestamp('earned_at'),
  },
);

export const itineraries = pgTable(
  'itineraries',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    date: timestamp('date', { mode: 'string', withTimezone: false }),
    activityIds: integer('activity_ids').array(),
    notes: text('notes'),
    createdAt: stringTimestamp('created_at'),
  },
);

// Relations (subset for common joins)
export const usersRelations = relations(users, ({ many }) => ({
  favorites: many(favorites),
  reviews: many(reviews),
  achievements: many(achievements),
  itineraries: many(itineraries),
}));

export const activitiesRelations = relations(activities, ({ many }) => ({
  reviews: many(reviews),
  favorites: many(favorites),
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

// Zod Schemas
const emailSchema = z.string().email();
const urlSchema = z.string().url().optional().or(z.literal(''));

export const usersInsertSchema = createInsertSchema(users, {
  email: emailSchema,
  role: z.enum(['user', 'admin', 'partner']).default('user'),
  avatarUrl: urlSchema,
  premiumExpiresAt: z.string().datetime().optional(),
  lastActiveDate: z.string().datetime().optional(),
});
export const usersSelectSchema = createSelectSchema(users);

export const categoriesInsertSchema = createInsertSchema(categories, {
  name: z.string().min(2),
  slug: z.string().min(2),
});
export const categoriesSelectSchema = createSelectSchema(categories);

export const activitiesInsertSchema = createInsertSchema(activities, {
  category: z.string().min(2),
  status: z.enum(['pending', 'approved', 'rejected'] as const),
  priceRange: z.enum(['$', '$$', '$$$', '$$$$']).optional(),
  imageUrl: z.string().url(),
  websiteUrl: urlSchema,
  latitude: z
    .string()
    .or(z.number())
    .transform(val => Number(val))
    .optional(),
  longitude: z
    .string()
    .or(z.number())
    .transform(val => Number(val))
    .optional(),
  tags: z.array(z.string()).optional(),
});
export const activitiesSelectSchema = createSelectSchema(activities);

export const favoritesInsertSchema = createInsertSchema(favorites);
export const favoritesSelectSchema = createSelectSchema(favorites);

export const reviewsInsertSchema = createInsertSchema(reviews, {
  rating: z.number().int().min(1).max(5),
});
export const reviewsSelectSchema = createSelectSchema(reviews);

export const packagesInsertSchema = createInsertSchema(packagesTable, {
  status: z.enum(['active', 'inactive']).default('inactive'),
  activityIds: z.array(z.number()).optional(),
});
export const packagesSelectSchema = createSelectSchema(packagesTable);

export const redemptionsInsertSchema = createInsertSchema(redemptions, {
  redemptionCode: z.string().min(6),
  status: z.enum(['active', 'redeemed', 'expired']).default('active'),
});
export const redemptionsSelectSchema = createSelectSchema(redemptions);

export const partnerBusinessesInsertSchema = createInsertSchema(partnerBusinesses, {
  email: emailSchema,
  stripeAccountId: z.string().optional(),
});
export const partnerBusinessesSelectSchema = createSelectSchema(partnerBusinesses);

export const prospectBusinessesInsertSchema = createInsertSchema(prospectBusinesses, {
  websiteUrl: urlSchema,
  source: z.enum(['google_places', 'manual']).default('manual'),
  status: z.enum(['new', 'contacted', 'claimed', 'verified']).default('new'),
});
export const prospectBusinessesSelectSchema = createSelectSchema(prospectBusinesses);

export const userSuggestionsInsertSchema = createInsertSchema(userSuggestions, {
  status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
});
export const userSuggestionsSelectSchema = createSelectSchema(userSuggestions);

export const achievementsInsertSchema = createInsertSchema(achievements);
export const achievementsSelectSchema = createSelectSchema(achievements);

export const itinerariesInsertSchema = createInsertSchema(itineraries, {
  activityIds: z.array(z.number()).optional(),
});
export const itinerariesSelectSchema = createSelectSchema(itineraries);

// Helpful Infer Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Favorite = typeof favorites.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Package = typeof packagesTable.$inferSelect;
export type Redemption = typeof redemptions.$inferSelect;
export type PartnerBusiness = typeof partnerBusinesses.$inferSelect;
export type ProspectBusiness = typeof prospectBusinesses.$inferSelect;
export type UserSuggestion = typeof userSuggestions.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type Itinerary = typeof itineraries.$inferSelect;
