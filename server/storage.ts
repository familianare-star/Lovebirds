// From javascript_log_in_with_replit and javascript_database blueprints
import {
  users,
  categories,
  activities,
  favorites,
  reviews,
  packages,
  purchases,
  suggestions,
  partnerContacts,
  businessEntities,
  partnershipTiers,
  partnerPromoCodes,
  partnerTransactions,
  webhookEvents,
  type User,
  type UpsertUser,
  type UserWithStats,
  type Category,
  type InsertCategory,
  type Activity,
  type InsertActivity,
  type ActivityWithCategory,
  type Favorite,
  type InsertFavorite,
  type Review,
  type InsertReview,
  type ReviewWithUser,
  type Package,
  type InsertPackage,
  type Purchase,
  type InsertPurchase,
  type PurchaseWithPackage,
  type Suggestion,
  type InsertSuggestion,
  type SuggestionWithUser,
  type PartnerContact,
  type InsertPartnerContact,
  type PartnerContactWithUser,
  type BusinessEntity,
  type InsertBusinessEntity,
  type PartnershipTier,
  type InsertPartnershipTier,
  type PartnerPromoCode,
  type InsertPartnerPromoCode,
  type PartnerTransaction,
  type InsertPartnerTransaction,
  type WebhookEvent,
  type InsertWebhookEvent,
  type PartnerTransactionWithDetails,
  type BusinessEntityWithRevenue,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, like, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, data: Partial<UpsertUser>): Promise<User | undefined>;
  getAllUsersWithStats(): Promise<UserWithStats[]>;
  
  // Category operations
  getCategories(): Promise<Category[]>;
  getCategory(id: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: InsertCategory): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<void>;
  
  // Activity operations
  getActivities(filters?: { 
    categoryId?: string; 
    search?: string;
    priceRange?: string;
    timeOfDay?: string;
    duration?: string;
  }): Promise<ActivityWithCategory[]>;
  getActivity(id: string): Promise<ActivityWithCategory | undefined>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  updateActivity(id: string, activity: InsertActivity): Promise<Activity | undefined>;
  deleteActivity(id: string): Promise<void>;
  
  // Favorite operations
  getFavoritesByUserId(userId: string): Promise<Favorite[]>;
  createFavorite(favorite: InsertFavorite): Promise<Favorite>;
  deleteFavorite(id: string): Promise<void>;
  
  // Review operations
  getReviewsByActivityId(activityId: string): Promise<ReviewWithUser[]>;
  getReviewsByUserId(userId: string): Promise<Review[]>;
  getReview(id: string): Promise<Review | undefined>;
  createReview(review: InsertReview): Promise<Review>;
  updateReview(id: string, review: Partial<InsertReview>): Promise<Review | undefined>;
  deleteReview(id: string): Promise<void>;
  getActivityAverageRating(activityId: string): Promise<{ averageRating: number | null; count: number }>;
  
  // Package operations
  getPackages(): Promise<Package[]>;
  getActivePackages(): Promise<Package[]>;
  getPackage(id: string): Promise<Package | undefined>;
  createPackage(pkg: InsertPackage): Promise<Package>;
  updatePackage(id: string, pkg: InsertPackage): Promise<Package | undefined>;
  deletePackage(id: string): Promise<void>;
  
  // Purchase operations
  getPurchasesByUserId(userId: string): Promise<PurchaseWithPackage[]>;
  getPurchase(id: string): Promise<Purchase | undefined>;
  createPurchase(purchase: InsertPurchase): Promise<Purchase>;
  updatePurchaseStatus(id: string, status: string): Promise<Purchase | undefined>;
  
  // Suggestion operations
  getSuggestions(): Promise<SuggestionWithUser[]>;
  getSuggestionsByUserId(userId: string): Promise<Suggestion[]>;
  getSuggestion(id: string): Promise<Suggestion | undefined>;
  createSuggestion(suggestion: InsertSuggestion): Promise<Suggestion>;
  updateSuggestionStatus(id: string, status: string): Promise<Suggestion | undefined>;
  deleteSuggestion(id: string): Promise<void>;
  
  // Partner Contact operations
  getPartnerContacts(): Promise<PartnerContactWithUser[]>;
  getPartnerContact(id: string): Promise<PartnerContact | undefined>;
  createPartnerContact(contact: InsertPartnerContact): Promise<PartnerContact>;
  updatePartnerContactStatus(id: string, status: string, userId?: string): Promise<PartnerContact | undefined>;
  deletePartnerContact(id: string): Promise<void>;
  
  // Business Entity operations
  getBusinessEntities(): Promise<BusinessEntity[]>;
  getBusinessEntity(id: string): Promise<BusinessEntity | undefined>;
  getBusinessEntityByUserId(userId: string): Promise<BusinessEntity | undefined>;
  createBusinessEntity(entity: InsertBusinessEntity): Promise<BusinessEntity>;
  updateBusinessEntity(id: string, entity: Partial<InsertBusinessEntity>): Promise<BusinessEntity | undefined>;
  deleteBusinessEntity(id: string): Promise<void>;
  
  // Partnership Tier operations
  getPartnershipTiers(): Promise<PartnershipTier[]>;
  getActivePartnershipTiers(): Promise<PartnershipTier[]>;
  getPartnershipTier(id: string): Promise<PartnershipTier | undefined>;
  createPartnershipTier(tier: InsertPartnershipTier): Promise<PartnershipTier>;
  updatePartnershipTier(id: string, tier: Partial<InsertPartnershipTier>): Promise<PartnershipTier | undefined>;
  deletePartnershipTier(id: string): Promise<void>;
  
  // Partner Promo Code operations
  getPromoCodesByBusinessId(businessEntityId: string): Promise<PartnerPromoCode[]>;
  getPromoCodeByCode(code: string): Promise<PartnerPromoCode | undefined>;
  createPromoCode(promoCode: InsertPartnerPromoCode): Promise<PartnerPromoCode>;
  deactivatePromoCode(id: string): Promise<PartnerPromoCode | undefined>;
  
  // Partner Transaction operations
  getTransactionsByBusinessId(businessEntityId: string): Promise<PartnerTransactionWithDetails[]>;
  getAllTransactions(): Promise<PartnerTransactionWithDetails[]>;
  createTransaction(transaction: InsertPartnerTransaction): Promise<PartnerTransaction>;
  getBusinessRevenueStats(businessEntityId: string): Promise<BusinessEntityWithRevenue | undefined>;
  
  // Webhook Event operations
  isWebhookEventProcessed(eventId: string): Promise<boolean>;
  createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent>;
  markWebhookEventProcessed(eventId: string, success: boolean, errorMessage?: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<UpsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getAllUsersWithStats(): Promise<UserWithStats[]> {
    const result = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        isAdmin: users.isAdmin,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        favoritesCount: sql<number>`(
          select cast(count(*) as int)
          from ${favorites}
          where ${favorites.userId} = ${users.id}
        )`,
        reviewsCount: sql<number>`(
          select cast(count(*) as int)
          from ${reviews}
          where ${reviews.userId} = ${users.id}
        )`,
        suggestionsCount: sql<number>`(
          select cast(count(*) as int)
          from ${suggestions}
          where ${suggestions.userId} = ${users.id}
        )`,
      })
      .from(users)
      .orderBy(users.createdAt);
    
    return result as UserWithStats[];
  }

  // Category operations
  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async getCategory(id: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategory(id: string, categoryData: InsertCategory): Promise<Category | undefined> {
    const [updated] = await db
      .update(categories)
      .set(categoryData)
      .where(eq(categories.id, id))
      .returning();
    return updated;
  }

  async deleteCategory(id: string): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  // Activity operations
  async getActivities(filters?: { 
    categoryId?: string; 
    search?: string;
    priceRange?: string;
    timeOfDay?: string;
    duration?: string;
  }): Promise<ActivityWithCategory[]> {
    let query = db
      .select({
        id: activities.id,
        title: activities.title,
        description: activities.description,
        categoryId: activities.categoryId,
        location: activities.location,
        latitude: activities.latitude,
        longitude: activities.longitude,
        imageUrl: activities.imageUrl,
        imageUrls: activities.imageUrls,
        priceRange: activities.priceRange,
        timeOfDay: activities.timeOfDay,
        duration: activities.duration,
        createdAt: activities.createdAt,
        updatedAt: activities.updatedAt,
        category: {
          id: categories.id,
          name: categories.name,
          description: categories.description,
          icon: categories.icon,
          createdAt: categories.createdAt,
        },
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id));

    const conditions = [];

    if (filters?.categoryId) {
      conditions.push(eq(activities.categoryId, filters.categoryId));
    }

    if (filters?.search) {
      const searchPattern = `%${filters.search}%`;
      conditions.push(
        or(
          like(activities.title, searchPattern),
          like(activities.description, searchPattern),
          like(activities.location, searchPattern)
        )!
      );
    }

    if (filters?.priceRange) {
      conditions.push(eq(activities.priceRange, filters.priceRange));
    }

    if (filters?.timeOfDay) {
      conditions.push(eq(activities.timeOfDay, filters.timeOfDay));
    }

    if (filters?.duration) {
      conditions.push(eq(activities.duration, filters.duration));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)!) as any;
    }

    const results = await query.orderBy(activities.createdAt);
    return results as ActivityWithCategory[];
  }

  async getActivity(id: string): Promise<ActivityWithCategory | undefined> {
    const [result] = await db
      .select({
        id: activities.id,
        title: activities.title,
        description: activities.description,
        categoryId: activities.categoryId,
        location: activities.location,
        latitude: activities.latitude,
        longitude: activities.longitude,
        imageUrl: activities.imageUrl,
        imageUrls: activities.imageUrls,
        priceRange: activities.priceRange,
        timeOfDay: activities.timeOfDay,
        duration: activities.duration,
        createdAt: activities.createdAt,
        updatedAt: activities.updatedAt,
        category: {
          id: categories.id,
          name: categories.name,
          description: categories.description,
          icon: categories.icon,
          createdAt: categories.createdAt,
        },
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id))
      .where(eq(activities.id, id));

    return result as ActivityWithCategory | undefined;
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    const [newActivity] = await db.insert(activities).values(activity).returning();
    return newActivity;
  }

  async updateActivity(id: string, activityData: InsertActivity): Promise<Activity | undefined> {
    const [updated] = await db
      .update(activities)
      .set({ ...activityData, updatedAt: new Date() })
      .where(eq(activities.id, id))
      .returning();
    return updated;
  }

  async deleteActivity(id: string): Promise<void> {
    await db.delete(activities).where(eq(activities.id, id));
  }

  // Favorite operations
  async getFavoritesByUserId(userId: string): Promise<Favorite[]> {
    return await db.select().from(favorites).where(eq(favorites.userId, userId));
  }

  async createFavorite(favorite: InsertFavorite): Promise<Favorite> {
    const [newFavorite] = await db.insert(favorites).values(favorite).returning();
    return newFavorite;
  }

  async deleteFavorite(id: string): Promise<void> {
    await db.delete(favorites).where(eq(favorites.id, id));
  }

  // Review operations
  async getReviewsByActivityId(activityId: string): Promise<ReviewWithUser[]> {
    const results = await db
      .select({
        id: reviews.id,
        userId: reviews.userId,
        activityId: reviews.activityId,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        updatedAt: reviews.updatedAt,
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
        },
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(eq(reviews.activityId, activityId))
      .orderBy(reviews.createdAt);
    
    return results as ReviewWithUser[];
  }

  async getReviewsByUserId(userId: string): Promise<Review[]> {
    return await db.select().from(reviews).where(eq(reviews.userId, userId));
  }

  async getReview(id: string): Promise<Review | undefined> {
    const [review] = await db.select().from(reviews).where(eq(reviews.id, id));
    return review;
  }

  async createReview(review: InsertReview): Promise<Review> {
    const [newReview] = await db.insert(reviews).values(review).returning();
    return newReview;
  }

  async updateReview(id: string, reviewData: Partial<InsertReview>): Promise<Review | undefined> {
    const [updated] = await db
      .update(reviews)
      .set({ ...reviewData, updatedAt: new Date() })
      .where(eq(reviews.id, id))
      .returning();
    return updated;
  }

  async deleteReview(id: string): Promise<void> {
    await db.delete(reviews).where(eq(reviews.id, id));
  }

  async getActivityAverageRating(activityId: string): Promise<{ averageRating: number | null; count: number }> {
    const result = await db
      .select({
        avg: sql<number>`AVG(${reviews.rating})::float`,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(reviews)
      .where(eq(reviews.activityId, activityId));
    
    if (result[0] && result[0].count > 0) {
      return {
        averageRating: Math.round(result[0].avg * 10) / 10,
        count: result[0].count,
      };
    }
    return { averageRating: null, count: 0 };
  }

  // Package operations
  async getPackages(): Promise<Package[]> {
    return await db.select().from(packages).orderBy(packages.createdAt);
  }

  async getActivePackages(): Promise<Package[]> {
    return await db.select().from(packages).where(eq(packages.isActive, true)).orderBy(packages.price);
  }

  async getPackage(id: string): Promise<Package | undefined> {
    const [pkg] = await db.select().from(packages).where(eq(packages.id, id));
    return pkg;
  }

  async createPackage(pkg: InsertPackage): Promise<Package> {
    const [newPackage] = await db.insert(packages).values(pkg).returning();
    return newPackage;
  }

  async updatePackage(id: string, pkgData: InsertPackage): Promise<Package | undefined> {
    const [updated] = await db
      .update(packages)
      .set({ ...pkgData, updatedAt: new Date() })
      .where(eq(packages.id, id))
      .returning();
    return updated;
  }

  async deletePackage(id: string): Promise<void> {
    await db.delete(packages).where(eq(packages.id, id));
  }

  // Purchase operations
  async getPurchasesByUserId(userId: string): Promise<PurchaseWithPackage[]> {
    const results = await db
      .select({
        id: purchases.id,
        userId: purchases.userId,
        packageId: purchases.packageId,
        stripePaymentIntentId: purchases.stripePaymentIntentId,
        amount: purchases.amount,
        status: purchases.status,
        createdAt: purchases.createdAt,
        updatedAt: purchases.updatedAt,
        package: {
          id: packages.id,
          name: packages.name,
          description: packages.description,
          price: packages.price,
          imageUrl: packages.imageUrl,
          activityIds: packages.activityIds,
          isActive: packages.isActive,
          createdAt: packages.createdAt,
          updatedAt: packages.updatedAt,
        },
      })
      .from(purchases)
      .innerJoin(packages, eq(purchases.packageId, packages.id))
      .where(eq(purchases.userId, userId))
      .orderBy(purchases.createdAt);
    
    return results as PurchaseWithPackage[];
  }

  async getPurchase(id: string): Promise<Purchase | undefined> {
    const [purchase] = await db.select().from(purchases).where(eq(purchases.id, id));
    return purchase;
  }

  async createPurchase(purchase: InsertPurchase): Promise<Purchase> {
    const [newPurchase] = await db.insert(purchases).values(purchase).returning();
    return newPurchase;
  }

  async updatePurchaseStatus(id: string, status: string): Promise<Purchase | undefined> {
    const [updated] = await db
      .update(purchases)
      .set({ status, updatedAt: new Date() })
      .where(eq(purchases.id, id))
      .returning();
    return updated;
  }

  // Suggestion operations
  async getSuggestions(): Promise<SuggestionWithUser[]> {
    const results = await db
      .select({
        id: suggestions.id,
        userId: suggestions.userId,
        title: suggestions.title,
        description: suggestions.description,
        location: suggestions.location,
        category: suggestions.category,
        status: suggestions.status,
        createdAt: suggestions.createdAt,
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(suggestions)
      .innerJoin(users, eq(suggestions.userId, users.id))
      .orderBy(suggestions.createdAt);
    
    return results as SuggestionWithUser[];
  }

  async getSuggestionsByUserId(userId: string): Promise<Suggestion[]> {
    return await db.select().from(suggestions).where(eq(suggestions.userId, userId)).orderBy(suggestions.createdAt);
  }

  async getSuggestion(id: string): Promise<Suggestion | undefined> {
    const [suggestion] = await db.select().from(suggestions).where(eq(suggestions.id, id));
    return suggestion;
  }

  async createSuggestion(suggestion: InsertSuggestion): Promise<Suggestion> {
    const [newSuggestion] = await db.insert(suggestions).values(suggestion).returning();
    return newSuggestion;
  }

  async updateSuggestionStatus(id: string, status: string): Promise<Suggestion | undefined> {
    const [updated] = await db
      .update(suggestions)
      .set({ status })
      .where(eq(suggestions.id, id))
      .returning();
    return updated;
  }

  async deleteSuggestion(id: string): Promise<void> {
    await db.delete(suggestions).where(eq(suggestions.id, id));
  }

  // Partner Contact operations
  async getPartnerContacts(): Promise<PartnerContactWithUser[]> {
    const results = await db
      .select({
        id: partnerContacts.id,
        businessName: partnerContacts.businessName,
        contactName: partnerContacts.contactName,
        email: partnerContacts.email,
        phone: partnerContacts.phone,
        businessType: partnerContacts.businessType,
        location: partnerContacts.location,
        website: partnerContacts.website,
        message: partnerContacts.message,
        status: partnerContacts.status,
        userId: partnerContacts.userId,
        createdAt: partnerContacts.createdAt,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
        },
      })
      .from(partnerContacts)
      .leftJoin(users, eq(partnerContacts.userId, users.id))
      .orderBy(partnerContacts.createdAt);
    
    return results as PartnerContactWithUser[];
  }

  async getPartnerContact(id: string): Promise<PartnerContact | undefined> {
    const [contact] = await db.select().from(partnerContacts).where(eq(partnerContacts.id, id));
    return contact;
  }

  async createPartnerContact(contact: InsertPartnerContact): Promise<PartnerContact> {
    const [newContact] = await db.insert(partnerContacts).values(contact).returning();
    return newContact;
  }

  async updatePartnerContactStatus(id: string, status: string, userId?: string): Promise<PartnerContact | undefined> {
    const updateData: any = { status };
    if (userId !== undefined) {
      updateData.userId = userId;
    }
    
    const [updated] = await db
      .update(partnerContacts)
      .set(updateData)
      .where(eq(partnerContacts.id, id))
      .returning();
    return updated;
  }

  async deletePartnerContact(id: string): Promise<void> {
    await db.delete(partnerContacts).where(eq(partnerContacts.id, id));
  }

  // Business Entity operations
  async getBusinessEntities(): Promise<BusinessEntity[]> {
    return await db.select().from(businessEntities).orderBy(businessEntities.createdAt);
  }

  async getBusinessEntity(id: string): Promise<BusinessEntity | undefined> {
    const [entity] = await db.select().from(businessEntities).where(eq(businessEntities.id, id));
    return entity;
  }

  async getBusinessEntityByUserId(userId: string): Promise<BusinessEntity | undefined> {
    const [entity] = await db.select().from(businessEntities).where(eq(businessEntities.userId, userId));
    return entity;
  }

  async createBusinessEntity(entity: InsertBusinessEntity): Promise<BusinessEntity> {
    const [newEntity] = await db.insert(businessEntities).values(entity).returning();
    return newEntity;
  }

  async updateBusinessEntity(id: string, entity: Partial<InsertBusinessEntity>): Promise<BusinessEntity | undefined> {
    const [updated] = await db
      .update(businessEntities)
      .set({ ...entity, updatedAt: new Date() })
      .where(eq(businessEntities.id, id))
      .returning();
    return updated;
  }

  async deleteBusinessEntity(id: string): Promise<void> {
    await db.delete(businessEntities).where(eq(businessEntities.id, id));
  }

  // Partnership Tier operations
  async getPartnershipTiers(): Promise<PartnershipTier[]> {
    return await db.select().from(partnershipTiers).orderBy(partnershipTiers.sortOrder, partnershipTiers.createdAt);
  }

  async getActivePartnershipTiers(): Promise<PartnershipTier[]> {
    return await db
      .select()
      .from(partnershipTiers)
      .where(eq(partnershipTiers.isActive, true))
      .orderBy(partnershipTiers.sortOrder, partnershipTiers.createdAt);
  }

  async getPartnershipTier(id: string): Promise<PartnershipTier | undefined> {
    const [tier] = await db.select().from(partnershipTiers).where(eq(partnershipTiers.id, id));
    return tier;
  }

  async createPartnershipTier(tier: InsertPartnershipTier): Promise<PartnershipTier> {
    const [newTier] = await db.insert(partnershipTiers).values(tier).returning();
    return newTier;
  }

  async updatePartnershipTier(id: string, tier: Partial<InsertPartnershipTier>): Promise<PartnershipTier | undefined> {
    const [updated] = await db
      .update(partnershipTiers)
      .set({ ...tier, updatedAt: new Date() })
      .where(eq(partnershipTiers.id, id))
      .returning();
    return updated;
  }

  async deletePartnershipTier(id: string): Promise<void> {
    await db.delete(partnershipTiers).where(eq(partnershipTiers.id, id));
  }

  // Partner Promo Code operations
  async getPromoCodesByBusinessId(businessEntityId: string): Promise<PartnerPromoCode[]> {
    return await db
      .select()
      .from(partnerPromoCodes)
      .where(eq(partnerPromoCodes.businessEntityId, businessEntityId))
      .orderBy(partnerPromoCodes.createdAt);
  }

  async getPromoCodeByCode(code: string): Promise<PartnerPromoCode | undefined> {
    const [promoCode] = await db
      .select()
      .from(partnerPromoCodes)
      .where(eq(partnerPromoCodes.code, code));
    return promoCode;
  }

  async createPromoCode(promoCode: InsertPartnerPromoCode): Promise<PartnerPromoCode> {
    const [newCode] = await db.insert(partnerPromoCodes).values(promoCode).returning();
    return newCode;
  }

  async deactivatePromoCode(id: string): Promise<PartnerPromoCode | undefined> {
    const [updated] = await db
      .update(partnerPromoCodes)
      .set({ isActive: false, deactivatedAt: new Date() })
      .where(eq(partnerPromoCodes.id, id))
      .returning();
    return updated;
  }

  // Partner Transaction operations
  async getTransactionsByBusinessId(businessEntityId: string): Promise<PartnerTransactionWithDetails[]> {
    const results = await db
      .select()
      .from(partnerTransactions)
      .leftJoin(businessEntities, eq(partnerTransactions.businessEntityId, businessEntities.id))
      .leftJoin(partnerPromoCodes, eq(partnerTransactions.promoCodeId, partnerPromoCodes.id))
      .where(eq(partnerTransactions.businessEntityId, businessEntityId))
      .orderBy(sql`${partnerTransactions.transactionDate} DESC`);

    return results.map(row => ({
      ...row.partner_transactions,
      businessEntity: row.business_entities!,
      promoCode: row.partner_promo_codes!,
    }));
  }

  async getAllTransactions(): Promise<PartnerTransactionWithDetails[]> {
    const results = await db
      .select()
      .from(partnerTransactions)
      .leftJoin(businessEntities, eq(partnerTransactions.businessEntityId, businessEntities.id))
      .leftJoin(partnerPromoCodes, eq(partnerTransactions.promoCodeId, partnerPromoCodes.id))
      .orderBy(sql`${partnerTransactions.transactionDate} DESC`);

    return results.map(row => ({
      ...row.partner_transactions,
      businessEntity: row.business_entities!,
      promoCode: row.partner_promo_codes!,
    }));
  }

  async createTransaction(transaction: InsertPartnerTransaction): Promise<PartnerTransaction> {
    const [newTransaction] = await db
      .insert(partnerTransactions)
      .values(transaction)
      .returning();
    return newTransaction;
  }

  async getBusinessRevenueStats(businessEntityId: string): Promise<BusinessEntityWithRevenue | undefined> {
    const [business] = await db
      .select()
      .from(businessEntities)
      .where(eq(businessEntities.id, businessEntityId));

    if (!business) return undefined;

    const promoCodes = await db
      .select()
      .from(partnerPromoCodes)
      .where(eq(partnerPromoCodes.businessEntityId, businessEntityId));

    const stats = await db
      .select({
        totalRevenue: sql<number>`COALESCE(SUM(${partnerTransactions.amount}), 0)`,
        totalRevenueShare: sql<number>`COALESCE(SUM(${partnerTransactions.revenueShareAmount}), 0)`,
        transactionCount: sql<number>`COUNT(*)`,
      })
      .from(partnerTransactions)
      .where(eq(partnerTransactions.businessEntityId, businessEntityId));

    return {
      ...business,
      promoCodes,
      totalRevenue: Number(stats[0]?.totalRevenue || 0),
      totalRevenueShare: Number(stats[0]?.totalRevenueShare || 0),
      transactionCount: Number(stats[0]?.transactionCount || 0),
    };
  }

  // Webhook Event operations
  async isWebhookEventProcessed(eventId: string): Promise<boolean> {
    const [event] = await db
      .select()
      .from(webhookEvents)
      .where(eq(webhookEvents.eventId, eventId));
    return !!event;
  }

  async createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent> {
    const [newEvent] = await db.insert(webhookEvents).values(event).returning();
    return newEvent;
  }

  async markWebhookEventProcessed(eventId: string, success: boolean, errorMessage?: string): Promise<void> {
    await db
      .update(webhookEvents)
      .set({
        processed: success,
        processedAt: new Date(),
        errorMessage: errorMessage || null,
      })
      .where(eq(webhookEvents.eventId, eventId));
  }
}

export const storage = new DatabaseStorage();
