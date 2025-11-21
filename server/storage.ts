// From javascript_log_in_with_replit and javascript_database blueprints
import {
  users,
  categories,
  activities,
  favorites,
  packageFavorites,
  wishlists,
  activityCollections,
  collectionTips,
  tipSettings,
  reviews,
  packages,
  purchases,
  activityCompletions,
  gifts,
  suggestions,
  partnerContacts,
  prospectBusinesses,
  businessEntities,
  partnershipTiers,
  partnerOnboardingSessions,
  partnerPromoCodes,
  partnerTransactions,
  partnerPayouts,
  webhookEvents,
  completedDates,
  challenges,
  userChallenges,
  badges,
  userBadges,
  userPoints,
  pointsTransactions,
  coupleStreaks,
  itineraries,
  itineraryStops,
  subscriptions,
  referrals,
  mysteryDates,
  notifications,
  ingestionJobs,
  ingestionResults,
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
  activityReports,
  type ActivityReport,
  type InsertActivityReport,
  type ActivityReportWithActivity,
  type PackageFavorite,
  type InsertPackageFavorite,
  type Wishlist,
  type InsertWishlist,
  type ActivityCollection,
  type InsertActivityCollection,
  type CollectionTip,
  type InsertCollectionTip,
  type TipSettings,
  type InsertTipSettings,
  type UpdateTipSettings,
  type Review,
  type InsertReview,
  type ReviewWithUser,
  type Package,
  type InsertPackage,
  type Purchase,
  type InsertPurchase,
  type PurchaseWithPackage,
  type ActivityCompletion,
  type InsertActivityCompletion,
  type Gift,
  type InsertGift,
  type Suggestion,
  type InsertSuggestion,
  type SuggestionWithUser,
  type PartnerContact,
  type InsertPartnerContact,
  type PartnerContactWithUser,
  type ProspectBusiness,
  type InsertProspectBusiness,
  type ProspectBusinessWithCategory,
  type BusinessEntity,
  type InsertBusinessEntity,
  type PartnershipTier,
  type InsertPartnershipTier,
  type PartnerOnboardingSession,
  type InsertPartnerOnboardingSession,
  type PartnerPromoCode,
  type InsertPartnerPromoCode,
  type PartnerTransaction,
  type InsertPartnerTransaction,
  type PartnerPayout,
  type InsertPartnerPayout,
  type PartnerPayoutWithDetails,
  type WebhookEvent,
  type InsertWebhookEvent,
  type PartnerTransactionWithDetails,
  type BusinessEntityWithRevenue,
  type CompletedDate,
  type InsertCompletedDate,
  type CompletedDateWithActivity,
  type Challenge,
  type InsertChallenge,
  type UserChallenge,
  type InsertUserChallenge,
  type UserChallengeWithChallenge,
  type Badge,
  type InsertBadge,
  type UserBadge,
  type InsertUserBadge,
  type UserBadgeWithBadge,
  type UserPoints,
  type PointsTransaction,
  type InsertPointsTransaction,
  type CoupleStreak,
  type Itinerary,
  type InsertItinerary,
  type ItineraryStop,
  type InsertItineraryStop,
  type ItineraryWithStops,
  type Subscription,
  type InsertSubscription,
  type Referral,
  type InsertReferral,
  type MysteryDate,
  type InsertMysteryDate,
  type Notification,
  type InsertNotification,
  type IngestionJob,
  type InsertIngestionJob,
  type IngestionResult,
  type InsertIngestionResult,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, like, sql, isNull } from "drizzle-orm";
import { geocodeLocation } from "./utils/geocoding";

export interface IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByShareToken(shareToken: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, data: Partial<UpsertUser>): Promise<User | undefined>;
  getAllUsersWithStats(): Promise<UserWithStats[]>;
  suspendUser(id: string): Promise<User | undefined>;
  unsuspendUser(id: string): Promise<User | undefined>;
  deactivateUser(id: string): Promise<User | undefined>;
  reactivateUser(id: string): Promise<User | undefined>;
  deleteUserAndDependents(id: string): Promise<void>;
  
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
  getFeaturedActivity(): Promise<ActivityWithCategory | undefined>;
  createActivity(activity: InsertActivity): Promise<Activity>;
  updateActivity(id: string, activity: Partial<InsertActivity>): Promise<Activity | undefined>;
  toggleActivityFeatured(id: string): Promise<Activity | undefined>;
  deleteActivity(id: string): Promise<void>;
  getActivitiesByBusinessEntity(businessEntityId: string): Promise<ActivityWithCategory[]>;
  getActivitiesByStatus(status: string): Promise<ActivityWithCategory[]>;
  updateActivityStatus(id: string, status: string, approvedByUserId?: string): Promise<Activity | undefined>;
  
  // Favorite operations
  getFavoritesByUserId(userId: string): Promise<Favorite[]>;
  createFavorite(favorite: InsertFavorite): Promise<Favorite>;
  deleteFavorite(id: string): Promise<void>;

  // Activity Report operations
  createActivityReport(report: InsertActivityReport): Promise<ActivityReport>;
  getActivityReports(status?: string): Promise<ActivityReportWithActivity[]>;
  updateActivityReportStatus(id: string, status: string): Promise<ActivityReport | undefined>;
  
  // Package Favorite operations
  getPackageFavoritesByUserId(userId: string): Promise<PackageFavorite[]>;
  createPackageFavorite(favorite: InsertPackageFavorite): Promise<PackageFavorite>;
  deletePackageFavorite(id: string): Promise<void>;
  
  // Wishlist operations
  getWishlistsByUserId(userId: string): Promise<Wishlist[]>;
  getWishlistWithActivities(userId: string): Promise<Array<Wishlist & { activity: ActivityWithCategory }>>;
  getWishlistWithPackages(userId: string): Promise<Array<Wishlist & { package: Package }>>;
  createWishlist(wishlist: InsertWishlist): Promise<Wishlist>;
  deleteWishlist(id: string): Promise<void>;
  updateWishlistNotes(id: string, notes: string): Promise<Wishlist | undefined>;
  
  // Activity Collection operations
  getActivityCollectionsByUserId(userId: string): Promise<ActivityCollection[]>;
  getActivityCollection(id: string): Promise<ActivityCollection | undefined>;
  getActivityCollectionByShareToken(shareToken: string): Promise<ActivityCollection | undefined>;
  createActivityCollection(collection: InsertActivityCollection): Promise<ActivityCollection>;
  deleteActivityCollection(id: string): Promise<void>;
  
  // Collection Tip operations
  getCollectionTipsByCollectionId(collectionId: string): Promise<CollectionTip[]>;
  getCollectionTip(id: string): Promise<CollectionTip | undefined>;
  getCollectionTipByCheckoutSession(sessionId: string): Promise<CollectionTip | undefined>;
  createCollectionTip(tip: InsertCollectionTip): Promise<CollectionTip>;
  updateCollectionTipStatus(id: string, status: string, paymentIntentId?: string): Promise<CollectionTip | undefined>;
  
  // Tip Settings operations
  getTipSettings(): Promise<TipSettings | undefined>;
  createTipSettings(settings: InsertTipSettings): Promise<TipSettings>;
  updateTipSettings(id: string, settings: UpdateTipSettings): Promise<TipSettings | undefined>;
  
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
  
  // Gift operations
  getAllGifts(): Promise<Gift[]>;
  getActiveGifts(): Promise<Gift[]>;
  getGift(id: string): Promise<Gift | undefined>;
  createGift(gift: InsertGift): Promise<Gift>;
  updateGift(id: string, gift: InsertGift): Promise<Gift | undefined>;
  deleteGift(id: string): Promise<void>;
  
  // Purchase operations
  getPurchasesByUserId(userId: string): Promise<PurchaseWithPackage[]>;
  getPurchase(id: string): Promise<Purchase | undefined>;
  getPurchaseByRedemptionCode(code: string): Promise<PurchaseWithPackage | undefined>;
  getPurchaseByPaymentIntent(paymentIntentId: string): Promise<Purchase | undefined>;
  createPurchase(purchase: InsertPurchase): Promise<Purchase>;
  updatePurchaseStatus(id: string, status: string): Promise<Purchase | undefined>;
  updatePurchaseWithRedemption(id: string, redemptionCode: string): Promise<Purchase | undefined>;
  redeemPurchase(redemptionCode: string, businessId: string): Promise<Purchase | undefined>;
  
  // Suggestion operations
  getSuggestions(): Promise<SuggestionWithUser[]>;
  getSuggestionsByUserId(userId: string): Promise<Suggestion[]>;
  getSuggestion(id: string): Promise<Suggestion | undefined>;
  createSuggestion(suggestion: InsertSuggestion): Promise<Suggestion>;
  updateSuggestionStatus(id: string, status: string): Promise<Suggestion | undefined>;
  deleteSuggestion(id: string): Promise<void>;
  convertSuggestionToProspect(suggestionId: string): Promise<ProspectBusiness>;
  
  // Partner Contact operations
  getPartnerContacts(): Promise<PartnerContactWithUser[]>;
  getPartnerContact(id: string): Promise<PartnerContact | undefined>;
  createPartnerContact(contact: InsertPartnerContact): Promise<PartnerContact>;
  updatePartnerContactStatus(id: string, status: string, userId?: string): Promise<PartnerContact | undefined>;
  deletePartnerContact(id: string): Promise<void>;
  
  // Prospect Business operations
  getProspectBusinesses(filters?: { categoryId?: string; outreachStatus?: string }): Promise<ProspectBusinessWithCategory[]>;
  getProspectBusiness(id: string): Promise<ProspectBusiness | undefined>;
  getProspectByWebsite(website: string): Promise<ProspectBusiness | undefined>;
  createProspectFromIngestion(data: {
    businessName: string;
    categoryId: string;
    address: string | null;
    website: string | null;
    imageUrl: string | null;
    sourceUrl: string;
    notes: string | null;
  }): Promise<ProspectBusiness>;
  updateProspectBusiness(id: string, data: Partial<InsertProspectBusiness>): Promise<ProspectBusiness | undefined>;
  getProspectActivities(prospectBusinessId: string): Promise<ActivityWithCategory[]>;
  getClaimableProspects(filters?: { categoryId?: string; search?: string }): Promise<ProspectBusinessWithCategory[]>;
  initiateProspectClaim(prospectId: string, userId: string | null, claimToken: string): Promise<ProspectBusiness | undefined>;
  verifyProspectClaim(token: string): Promise<ProspectBusiness | undefined>;
  convertProspectToPartner(prospectId: string, userId: string): Promise<{ businessEntity: BusinessEntity; updatedActivities: number }>;
  getProspectByClaimToken(token: string): Promise<ProspectBusiness | undefined>;
  
  // Business Entity operations
  getBusinessEntities(): Promise<BusinessEntity[]>;
  getBusinessEntity(id: string): Promise<BusinessEntity | undefined>;
  getBusinessEntityByUserId(userId: string): Promise<BusinessEntity | undefined>;
  createBusinessEntity(entity: InsertBusinessEntity): Promise<BusinessEntity>;
  updateBusinessEntity(id: string, entity: Partial<InsertBusinessEntity>): Promise<BusinessEntity | undefined>;
  deleteBusinessEntity(id: string): Promise<void>;
  getPartnerRedemptions(businessEntityId: string): Promise<PurchaseWithPackage[]>;
  
  // Partnership Tier operations
  getPartnershipTiers(): Promise<PartnershipTier[]>;
  getActivePartnershipTiers(): Promise<PartnershipTier[]>;
  getPartnershipTier(id: string): Promise<PartnershipTier | undefined>;
  createPartnershipTier(tier: InsertPartnershipTier): Promise<PartnershipTier>;
  updatePartnershipTier(id: string, tier: Partial<InsertPartnershipTier>): Promise<PartnershipTier | undefined>;
  deletePartnershipTier(id: string): Promise<void>;
  
  // Partner Onboarding Session operations
  createOnboardingSession(session: InsertPartnerOnboardingSession): Promise<PartnerOnboardingSession>;
  getOnboardingSession(id: string): Promise<PartnerOnboardingSession | undefined>;
  getOnboardingSessionByToken(token: string): Promise<PartnerOnboardingSession | undefined>;
  updateOnboardingSession(id: string, session: Partial<InsertPartnerOnboardingSession>): Promise<PartnerOnboardingSession | undefined>;
  deleteOnboardingSession(id: string): Promise<void>;
  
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
  
  // Partner Payout operations
  getPayoutsByBusinessId(businessEntityId: string): Promise<PartnerPayoutWithDetails[]>;
  getAllPayouts(status?: string): Promise<PartnerPayoutWithDetails[]>;
  getPayout(id: string): Promise<PartnerPayout | undefined>;
  createPayout(payout: InsertPartnerPayout): Promise<PartnerPayout>;
  updatePayoutStatus(id: string, status: string, payoutDate?: Date, payoutMethod?: string, notes?: string): Promise<PartnerPayout | undefined>;
  getBusinessPendingPayoutAmount(businessEntityId: string): Promise<number>;
  getPayoutByPurchaseId(purchaseId: string): Promise<PartnerPayout | null>;
  
  // Webhook Event operations
  isWebhookEventProcessed(eventId: string): Promise<boolean>;
  createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent>;
  markWebhookEventProcessed(eventId: string, success: boolean, errorMessage?: string): Promise<void>;

  // Completed Dates operations
  getCompletedDatesByUserId(userId: string): Promise<CompletedDateWithActivity[]>;
  getCompletedDate(id: string): Promise<CompletedDate | undefined>;
  createCompletedDate(completedDate: InsertCompletedDate): Promise<CompletedDate>;
  deleteCompletedDate(id: string): Promise<void>;

  // Challenge operations
  getChallenges(): Promise<Challenge[]>;
  getActiveChallenges(): Promise<Challenge[]>;
  getChallenge(id: string): Promise<Challenge | undefined>;
  createChallenge(challenge: InsertChallenge): Promise<Challenge>;
  updateChallenge(id: string, challenge: Partial<InsertChallenge>): Promise<Challenge | undefined>;
  deleteChallenge(id: string): Promise<void>;

  // User Challenge operations
  getUserChallenges(userId: string): Promise<UserChallengeWithChallenge[]>;
  getUserChallenge(userId: string, challengeId: string): Promise<UserChallenge | undefined>;
  createUserChallenge(userChallenge: InsertUserChallenge): Promise<UserChallenge>;
  updateUserChallengeProgress(id: string, progress: number, isCompleted: boolean): Promise<UserChallenge | undefined>;

  // Badge operations
  getBadges(): Promise<Badge[]>;
  getBadge(id: string): Promise<Badge | undefined>;
  createBadge(badge: InsertBadge): Promise<Badge>;
  updateBadge(id: string, badge: Partial<InsertBadge>): Promise<Badge | undefined>;
  deleteBadge(id: string): Promise<void>;

  // User Badge operations
  getUserBadges(userId: string): Promise<UserBadgeWithBadge[]>;
  awardBadge(userId: string, badgeId: string): Promise<UserBadge>;
  hasUserEarnedBadge(userId: string, badgeId: string): Promise<boolean>;

  // Points operations
  getUserPoints(userId: string): Promise<UserPoints | undefined>;
  getOrCreateUserPoints(userId: string): Promise<UserPoints>;
  addPoints(userId: string, amount: number, reason: string, relatedId?: string): Promise<PointsTransaction>;
  spendPoints(userId: string, amount: number, reason: string): Promise<PointsTransaction>;
  getPointsTransactions(userId: string): Promise<PointsTransaction[]>;

  // Streak operations
  getCoupleStreak(userId: string): Promise<CoupleStreak | undefined>;
  getOrCreateStreak(userId: string): Promise<CoupleStreak>;
  updateStreak(userId: string, currentStreak: number, longestStreak: number): Promise<CoupleStreak | undefined>;

  // Itinerary operations
  getItineraries(userId: string): Promise<Itinerary[]>;
  getPublicItineraries(): Promise<Itinerary[]>;
  getItinerary(id: string): Promise<ItineraryWithStops | undefined>;
  createItinerary(itinerary: InsertItinerary): Promise<Itinerary>;
  updateItinerary(id: string, itinerary: Partial<InsertItinerary>): Promise<Itinerary | undefined>;
  deleteItinerary(id: string): Promise<void>;

  // Itinerary Stop operations
  createItineraryStop(stop: InsertItineraryStop): Promise<ItineraryStop>;
  updateItineraryStop(id: string, stop: Partial<InsertItineraryStop>): Promise<ItineraryStop | undefined>;
  deleteItineraryStop(id: string): Promise<void>;

  // Subscription operations
  getSubscription(userId: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(userId: string, subscription: Partial<InsertSubscription>): Promise<Subscription | undefined>;
  isUserPremium(userId: string): Promise<boolean>;

  // Referral operations
  getReferralsByReferrerId(referrerId: string): Promise<Referral[]>;
  getReferralByCode(code: string): Promise<Referral | undefined>;
  createReferral(referral: InsertReferral): Promise<Referral>;
  completeReferral(code: string, referredUserId: string): Promise<Referral | undefined>;

  // Mystery Date operations
  getMysteryDatesByUserId(userId: string): Promise<MysteryDate[]>;
  getMysteryDate(id: string): Promise<MysteryDate | undefined>;
  createMysteryDate(mysteryDate: InsertMysteryDate): Promise<MysteryDate>;
  revealMysteryDate(id: string): Promise<MysteryDate | undefined>;
  updateMysteryDateItinerary(id: string, itineraryId: string): Promise<MysteryDate | undefined>;
  deleteMysteryDate(id: string, userId: string): Promise<void>;

  // Notification operations
  getNotificationsByUserId(userId: string): Promise<Notification[]>;
  getUnreadNotifications(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: string): Promise<Notification | undefined>;
  markAllNotificationsAsRead(userId: string): Promise<void>;

  // Ingestion operations
  createIngestionJob(job: InsertIngestionJob): Promise<IngestionJob>;
  getIngestionJob(id: string): Promise<IngestionJob | undefined>;
  getIngestionJobsByStatus(status: string): Promise<IngestionJob[]>;
  getIngestionJobStats(): Promise<{ total: number; pending: number; processing: number; completed: number; failed: number }>;
  updateIngestionJob(id: string, updates: Partial<InsertIngestionJob>): Promise<IngestionJob | undefined>;
  createIngestionResult(result: InsertIngestionResult): Promise<IngestionResult>;
  getIngestionResultsByJobId(jobId: string): Promise<IngestionResult[]>;
  getIngestionResultsByStatus(status: string, limit?: number): Promise<IngestionResult[]>;
  updateIngestionResult(id: string, updates: Partial<InsertIngestionResult>): Promise<IngestionResult | undefined>;
  countIngestionResultsByStatus(status: string | null): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // User operations (IMPORTANT: mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    // Try to find by Replit subject ID first (OAuth users)
    const [userBySub] = await db.select().from(users).where(eq(users.replitSub, id));
    if (userBySub) return userBySub;
    
    // Fall back to looking up by database ID (partner accounts created before OAuth)
    const [userById] = await db.select().from(users).where(eq(users.id, id));
    return userById;
  }

  async getUserByShareToken(shareToken: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.wishlistShareToken, shareToken));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // CRITICAL FIX: Handle OAuth + Partner approval merge scenario
    // Priority: email is the primary identifier (more stable than Replit ID)
    
    // First, check if user exists by email (if email is provided)
    let existingUserByEmail: User[] = [];
    if (userData.email) {
      existingUserByEmail = await db
        .select()
        .from(users)
        .where(eq(users.email, userData.email))
        .limit(1);
    }

    if (existingUserByEmail.length > 0) {
      // User exists by email - UPDATE it (keep existing ID to avoid conflicts)
      console.log(`[UPSERT] User exists with email ${userData.email}, updating...`);
      
      const updateData: any = {
        firstName: userData.firstName,
        lastName: userData.lastName,
        profileImageUrl: userData.profileImageUrl,
        isAdmin: userData.isAdmin !== undefined ? userData.isAdmin : existingUserByEmail[0].isAdmin,
        isBusiness: userData.isBusiness !== undefined ? userData.isBusiness : existingUserByEmail[0].isBusiness,
        updatedAt: new Date(),
      };
      
      // If this is an OAuth login, store the Replit subject ID for future lookups
      if (userData.id && userData.id !== existingUserByEmail[0].id) {
        console.log(`[UPSERT] Storing Replit subject ID ${userData.id} for existing user ${existingUserByEmail[0].id}`);
        updateData.replitSub = userData.id;
      }
      
      const [user] = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, existingUserByEmail[0].id))
        .returning();
      return user;
    }
    
    // Check if user exists by ID (for OAuth users who already have an account)
    if (userData.id) {
      const existingUserById = await db
        .select()
        .from(users)
        .where(eq(users.id, userData.id))
        .limit(1);
      
      if (existingUserById.length > 0) {
        console.log(`[UPSERT] User exists with ID/replitSub ${userData.id}, updating...`);
        const [user] = await db
          .update(users)
          .set({
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            profileImageUrl: userData.profileImageUrl,
            replitSub: userData.id, // Ensure replitSub is set for OAuth users
            isAdmin: userData.isAdmin !== undefined ? userData.isAdmin : existingUserById[0].isAdmin,
            isBusiness: userData.isBusiness !== undefined ? userData.isBusiness : existingUserById[0].isBusiness,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingUserById[0].id))
          .returning();
        return user;
      }
    }

    // No existing user found - safe to insert
    console.log(`[UPSERT] Creating new user with email ${userData.email}`);
    const insertData: any = { ...userData };
    
    // For OAuth users, store the Replit subject ID in both id and replitSub
    if (userData.id) {
      insertData.replitSub = userData.id;
    }
    
    const [user] = await db
      .insert(users)
      .values(insertData)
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

  async suspendUser(id: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ 
        suspendedAt: new Date().toISOString(),
        updatedAt: new Date()
      })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async unsuspendUser(id: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ 
        suspendedAt: null,
        updatedAt: new Date()
      })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async deactivateUser(id: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ 
        isActive: false,
        deactivatedAt: new Date().toISOString(),
        updatedAt: new Date()
      })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async reactivateUser(id: string): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ 
        isActive: true,
        deactivatedAt: null,
        suspendedAt: null,
        updatedAt: new Date()
      })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async deleteUserAndDependents(id: string): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.delete(users).where(eq(users.id, id));
    });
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
        activity: activities,
        category: categories,
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id));

    const conditions = [
      // Only show approved activities on public site
      eq(activities.status, 'approved')
    ];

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
    return results.map(row => ({
      ...row.activity,
      category: row.category,
    }));
  }

  async getActivity(id: string): Promise<ActivityWithCategory | undefined> {
    const [result] = await db
      .select({
        activity: activities,
        category: categories,
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id))
      .where(and(
        eq(activities.id, id),
        eq(activities.status, 'approved')  // Only show approved activities
      )!);

    if (!result) return undefined;

    return {
      ...result.activity,
      category: result.category,
    };
  }

  async createActivity(activity: InsertActivity): Promise<Activity> {
    let activityData = { ...activity };
    
    // Compute location field from structured address fields
    if (activityData.city && activityData.state) {
      const parts = [];
      if (activityData.street) parts.push(activityData.street);
      parts.push(activityData.city);
      parts.push(activityData.state);
      if (activityData.zipCode) parts.push(activityData.zipCode);
      activityData.location = parts.join(', ');
    }
    
    // Auto-geocode using structured address fields
    if (!activityData.latitude || !activityData.longitude) {
      if (activityData.city && activityData.state) {
        console.log('[GEOCODING] Geocoding activity:', activityData.title);
        
        // Build geocoding query from structured fields
        const geoQuery = activityData.street
          ? `${activityData.street}, ${activityData.city}, ${activityData.state}${activityData.zipCode ? ' ' + activityData.zipCode : ''}`
          : `${activityData.city}, ${activityData.state}`;
        
        const geocoded = await geocodeLocation(geoQuery);
        if (geocoded) {
          console.log('[GEOCODING] ✅ Successfully geocoded to:', geocoded.latitude, geocoded.longitude);
          activityData.latitude = geocoded.latitude;
          activityData.longitude = geocoded.longitude;
        } else {
          console.log('[GEOCODING] ❌ Failed to geocode');
        }
      }
    }
    
    const [newActivity] = await db.insert(activities).values(activityData).returning();
    return newActivity;
  }

  async updateActivity(id: string, activityData: Partial<InsertActivity>): Promise<Activity | undefined> {
    let dataToUpdate = { ...activityData };
    
    // Compute location field from structured address fields
    if (dataToUpdate.city && dataToUpdate.state) {
      const parts = [];
      if (dataToUpdate.street) parts.push(dataToUpdate.street);
      parts.push(dataToUpdate.city);
      parts.push(dataToUpdate.state);
      if (dataToUpdate.zipCode) parts.push(dataToUpdate.zipCode);
      dataToUpdate.location = parts.join(', ');
    }
    
    // Auto-geocode using structured address fields
    if (!dataToUpdate.latitude || !dataToUpdate.longitude) {
      if (dataToUpdate.city && dataToUpdate.state) {
        const geoQuery = dataToUpdate.street
          ? `${dataToUpdate.street}, ${dataToUpdate.city}, ${dataToUpdate.state}${dataToUpdate.zipCode ? ' ' + dataToUpdate.zipCode : ''}`
          : `${dataToUpdate.city}, ${dataToUpdate.state}`;
        
        const geocoded = await geocodeLocation(geoQuery);
        if (geocoded) {
          dataToUpdate.latitude = geocoded.latitude;
          dataToUpdate.longitude = geocoded.longitude;
        }
      }
    }
    
    const [updated] = await db
      .update(activities)
      .set({ ...dataToUpdate, updatedAt: new Date() })
      .where(eq(activities.id, id))
      .returning();
    return updated;
  }

  async getFeaturedActivity(): Promise<ActivityWithCategory | undefined> {
    const [result] = await db
      .select({
        activity: activities,
        category: categories,
      })
      .from(activities)
      .leftJoin(categories, eq(activities.categoryId, categories.id))
      .where(and(
        eq(activities.featured, true),
        eq(activities.status, 'approved')  // Only show approved activities
      )!)
      .limit(1);

    if (!result) return undefined;

    return {
      ...result.activity,
      category: result.category!,
    };
  }

  async toggleActivityFeatured(id: string): Promise<Activity | undefined> {
    // First, unfeature any currently featured activity
    await db
      .update(activities)
      .set({ featured: false })
      .where(eq(activities.featured, true));

    // Then feature the selected activity
    const [updated] = await db
      .update(activities)
      .set({ featured: true, updatedAt: new Date() })
      .where(eq(activities.id, id))
      .returning();
    
    return updated;
  }

  async deleteActivity(id: string): Promise<void> {
    await db.delete(activities).where(eq(activities.id, id));
  }

  async getActivitiesByBusinessEntity(businessEntityId: string): Promise<ActivityWithCategory[]> {
    const results = await db
      .select({
        activity: activities,
        category: categories,
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id))
      .where(eq(activities.businessEntityId, businessEntityId))
      .orderBy(activities.createdAt);

    return results.map(row => ({
      ...row.activity,
      category: row.category,
    }));
  }

  async getActivitiesByStatus(status: string): Promise<ActivityWithCategory[]> {
    const results = await db
      .select({
        activity: activities,
        category: categories,
      })
      .from(activities)
      .innerJoin(categories, eq(activities.categoryId, categories.id))
      .where(eq(activities.status, status))
      .orderBy(activities.createdAt);

    return results.map(row => ({
      ...row.activity,
      category: row.category,
    }));
  }

  async updateActivityStatus(id: string, status: string, approvedByUserId?: string): Promise<Activity | undefined> {
    // Validate status values
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      throw new Error('Invalid status value');
    }

    // For approved status: require approvedByUserId and verify admin role
    if (status === 'approved') {
      if (!approvedByUserId) {
        throw new Error('Admin approval required');
      }
      
      // Verify the approving user is actually an admin
      // Look up by users.id (which contains the OIDC sub value)
      const [approver] = await db
        .select()
        .from(users)
        .where(eq(users.id, approvedByUserId))
        .limit(1);
      
      if (!approver || !approver.isAdmin) {
        throw new Error('Only admins can approve activities');
      }
    }

    const updateData: any = {
      status,
      updatedAt: new Date(),
    };

    // For approved status: set approval metadata
    if (status === 'approved') {
      updateData.approvedByUserId = approvedByUserId;
      updateData.publishedAt = new Date().toISOString();
    } else {
      // For rejected/pending: clear approval data
      updateData.approvedByUserId = null;
      updateData.publishedAt = null;
    }

    const [updated] = await db
      .update(activities)
      .set(updateData)
      .where(eq(activities.id, id))
      .returning();

    return updated;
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

  // Package Favorite operations
  async getPackageFavoritesByUserId(userId: string): Promise<PackageFavorite[]> {
    return await db.select().from(packageFavorites).where(eq(packageFavorites.userId, userId));
  }

  async createPackageFavorite(favorite: InsertPackageFavorite): Promise<PackageFavorite> {
    const [newFavorite] = await db.insert(packageFavorites).values(favorite).returning();
    return newFavorite;
  }

  async deletePackageFavorite(id: string): Promise<void> {
    await db.delete(packageFavorites).where(eq(packageFavorites.id, id));
  }

  // Wishlist operations
  async getWishlistsByUserId(userId: string): Promise<Wishlist[]> {
    return await db.select().from(wishlists).where(eq(wishlists.userId, userId));
  }

  async getWishlistWithActivities(userId: string): Promise<Array<Wishlist & { activity: ActivityWithCategory }>> {
    const results = await db
      .select({
        id: wishlists.id,
        userId: wishlists.userId,
        activityId: wishlists.activityId,
        packageId: wishlists.packageId,
        notes: wishlists.notes,
        createdAt: wishlists.createdAt,
        activity: {
          id: activities.id,
          title: activities.title,
          description: activities.description,
          categoryId: activities.categoryId,
          street: activities.street,
          city: activities.city,
          state: activities.state,
          zipCode: activities.zipCode,
          location: activities.location,
          latitude: activities.latitude,
          longitude: activities.longitude,
          website: activities.website,
          imageUrl: activities.imageUrl,
          imageUrls: activities.imageUrls,
          priceRange: activities.priceRange,
          timeOfDay: activities.timeOfDay,
          duration: activities.duration,
          isPaid: activities.isPaid,
          price: activities.price,
          featured: activities.featured,
          featuredUntil: activities.featuredUntil,
          businessEntityId: activities.businessEntityId,
          prospectBusinessId: activities.prospectBusinessId,
          revenueSharePercent: activities.revenueSharePercent,
          status: activities.status,
          submittedByUserId: activities.submittedByUserId,
          approvedByUserId: activities.approvedByUserId,
          publishedAt: activities.publishedAt,
          createdAt: activities.createdAt,
          updatedAt: activities.updatedAt,
        },
        category: categories,
      })
      .from(wishlists)
      .innerJoin(activities, eq(wishlists.activityId, activities.id))
      .innerJoin(categories, eq(activities.categoryId, categories.id))
      .where(eq(wishlists.userId, userId))
      .orderBy(wishlists.createdAt);

    return results.map(row => ({
      id: row.id,
      userId: row.userId,
      activityId: row.activityId,
      packageId: row.packageId,
      notes: row.notes,
      createdAt: row.createdAt,
      activity: {
        ...row.activity,
        category: row.category,
      },
    }));
  }

  async getWishlistWithPackages(userId: string): Promise<Array<Wishlist & { package: Package }>> {
    const results = await db
      .select({
        id: wishlists.id,
        userId: wishlists.userId,
        activityId: wishlists.activityId,
        packageId: wishlists.packageId,
        notes: wishlists.notes,
        createdAt: wishlists.createdAt,
        package: packages,
      })
      .from(wishlists)
      .innerJoin(packages, eq(wishlists.packageId, packages.id))
      .where(eq(wishlists.userId, userId))
      .orderBy(wishlists.createdAt);

    return results.map(row => ({
      id: row.id,
      userId: row.userId,
      activityId: row.activityId,
      packageId: row.packageId,
      notes: row.notes,
      createdAt: row.createdAt,
      package: row.package,
    }));
  }

  async createWishlist(wishlist: InsertWishlist): Promise<Wishlist> {
    const [newWishlist] = await db.insert(wishlists).values(wishlist).returning();
    return newWishlist;
  }

  async deleteWishlist(id: string): Promise<void> {
    await db.delete(wishlists).where(eq(wishlists.id, id));
  }

  async updateWishlistNotes(id: string, notes: string): Promise<Wishlist | undefined> {
    const [updated] = await db
      .update(wishlists)
      .set({ notes })
      .where(eq(wishlists.id, id))
      .returning();
    return updated;
  }

  // Activity Collection operations
  async getActivityCollectionsByUserId(userId: string): Promise<ActivityCollection[]> {
    return await db.select().from(activityCollections).where(eq(activityCollections.userId, userId)).orderBy(activityCollections.createdAt);
  }

  async getActivityCollection(id: string): Promise<ActivityCollection | undefined> {
    const [collection] = await db.select().from(activityCollections).where(eq(activityCollections.id, id));
    return collection;
  }

  async getActivityCollectionByShareToken(shareToken: string): Promise<ActivityCollection | undefined> {
    const [collection] = await db.select().from(activityCollections).where(eq(activityCollections.shareToken, shareToken));
    return collection;
  }

  async createActivityCollection(collection: InsertActivityCollection): Promise<ActivityCollection> {
    const [newCollection] = await db.insert(activityCollections).values(collection).returning();
    return newCollection;
  }

  async deleteActivityCollection(id: string): Promise<void> {
    await db.delete(activityCollections).where(eq(activityCollections.id, id));
  }

  // Collection Tip operations
  async getCollectionTipsByCollectionId(collectionId: string): Promise<CollectionTip[]> {
    return await db
      .select()
      .from(collectionTips)
      .where(eq(collectionTips.collectionId, collectionId))
      .orderBy(collectionTips.createdAt);
  }

  async getCollectionTip(id: string): Promise<CollectionTip | undefined> {
    const [tip] = await db.select().from(collectionTips).where(eq(collectionTips.id, id));
    return tip;
  }

  async getCollectionTipByCheckoutSession(sessionId: string): Promise<CollectionTip | undefined> {
    const [tip] = await db
      .select()
      .from(collectionTips)
      .where(eq(collectionTips.stripeCheckoutSessionId, sessionId));
    return tip;
  }

  async createCollectionTip(tip: InsertCollectionTip): Promise<CollectionTip> {
    const [newTip] = await db.insert(collectionTips).values(tip).returning();
    return newTip;
  }

  async updateCollectionTipStatus(id: string, status: string, paymentIntentId?: string): Promise<CollectionTip | undefined> {
    const updateData: any = { status };
    if (paymentIntentId) {
      updateData.stripePaymentIntentId = paymentIntentId;
    }
    const [updated] = await db
      .update(collectionTips)
      .set(updateData)
      .where(eq(collectionTips.id, id))
      .returning();
    return updated;
  }

  // Tip Settings operations
  async getTipSettings(): Promise<TipSettings | undefined> {
    const [settings] = await db.select().from(tipSettings).limit(1);
    return settings;
  }

  async createTipSettings(settings: InsertTipSettings): Promise<TipSettings> {
    const [newSettings] = await db.insert(tipSettings).values(settings).returning();
    return newSettings;
  }

  async updateTipSettings(id: string, settings: UpdateTipSettings): Promise<TipSettings | undefined> {
    const [updated] = await db
      .update(tipSettings)
      .set({ presetAmountsCents: settings.presetAmountsCents, updatedAt: new Date() })
      .where(eq(tipSettings.id, id))
      .returning();
    return updated;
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

  // Gift operations
  async getAllGifts(): Promise<Gift[]> {
    return await db.select().from(gifts).orderBy(gifts.createdAt);
  }

  async getActiveGifts(): Promise<Gift[]> {
    return await db.select().from(gifts)
      .where(eq(gifts.isActive, true))
      .orderBy(gifts.featured, gifts.createdAt);
  }

  async getGift(id: string): Promise<Gift | undefined> {
    const result = await db.select().from(gifts).where(eq(gifts.id, id)).limit(1);
    return result[0];
  }

  async createGift(gift: InsertGift): Promise<Gift> {
    const result = await db.insert(gifts).values(gift).returning();
    return result[0];
  }

  async updateGift(id: string, gift: InsertGift): Promise<Gift | undefined> {
    const result = await db.update(gifts)
      .set({ ...gift, updatedAt: new Date() })
      .where(eq(gifts.id, id))
      .returning();
    return result[0];
  }

  async deleteGift(id: string): Promise<void> {
    await db.delete(gifts).where(eq(gifts.id, id));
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
        redemptionCode: purchases.redemptionCode,
        isRedeemed: purchases.isRedeemed,
        redeemedAt: purchases.redeemedAt,
        businessEntityId: purchases.businessEntityId,
        revenueShareAmount: purchases.revenueShareAmount,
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

  async getPurchaseByRedemptionCode(code: string): Promise<PurchaseWithPackage | undefined> {
    const results = await db
      .select({
        purchase: purchases,
        package: packages,
      })
      .from(purchases)
      .leftJoin(packages, eq(purchases.packageId, packages.id))
      .where(eq(purchases.redemptionCode, code));

    if (results.length === 0) return undefined;

    const { purchase, package: pkg } = results[0];
    return {
      ...purchase,
      package: pkg!,
    };
  }

  async getPurchaseByPaymentIntent(paymentIntentId: string): Promise<Purchase | undefined> {
    const [purchase] = await db
      .select()
      .from(purchases)
      .where(eq(purchases.stripePaymentIntentId, paymentIntentId));
    return purchase;
  }

  async updatePurchaseWithRedemption(id: string, redemptionCode: string): Promise<Purchase | undefined> {
    const [updated] = await db
      .update(purchases)
      .set({ 
        redemptionCode,
        status: 'completed',
        updatedAt: new Date() 
      })
      .where(eq(purchases.id, id))
      .returning();
    return updated;
  }

  async redeemPurchase(redemptionCode: string, businessId: string): Promise<Purchase | undefined> {
    const [updated] = await db
      .update(purchases)
      .set({ 
        isRedeemed: true,
        redeemedAt: new Date(),
        redeemedByBusinessId: businessId,
        updatedAt: new Date()
      })
      .where(eq(purchases.redemptionCode, redemptionCode))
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

  async convertSuggestionToProspect(suggestionId: string): Promise<ProspectBusiness> {
    // Get the suggestion
    const suggestion = await this.getSuggestion(suggestionId);
    if (!suggestion) {
      throw new Error("Suggestion not found");
    }

    if (!suggestion.website) {
      throw new Error("Suggestion must have a website to be converted to a prospect");
    }

    // Check if a prospect with this website already exists
    const existing = await db
      .select()
      .from(prospectBusinesses)
      .where(eq(prospectBusinesses.website, suggestion.website))
      .limit(1);

    if (existing.length > 0) {
      throw new Error("A prospect with this website already exists");
    }

    // Create a prospect business from the suggestion
    const [prospect] = await db
      .insert(prospectBusinesses)
      .values({
        businessName: suggestion.title,
        categoryId: suggestion.category || null,
        address: suggestion.location || null,
        website: suggestion.website,
        outreachStatus: 'not_contacted',
        notes: `Converted from user suggestion: ${suggestion.description}\n\nSuggested by user ID: ${suggestion.userId}`,
        sourceUrl: 'User Suggestion',
      })
      .returning();

    // Mark the suggestion as approved
    await this.updateSuggestionStatus(suggestionId, 'approved');

    return prospect;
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

  // Prospect Business operations
  async getProspectBusinesses(filters?: { categoryId?: string; outreachStatus?: string }): Promise<ProspectBusinessWithCategory[]> {
    let query = db
      .select({
        id: prospectBusinesses.id,
        businessName: prospectBusinesses.businessName,
        categoryId: prospectBusinesses.categoryId,
        address: prospectBusinesses.address,
        contactEmail: prospectBusinesses.contactEmail,
        contactPhone: prospectBusinesses.contactPhone,
        website: prospectBusinesses.website,
        outreachStatus: prospectBusinesses.outreachStatus,
        notes: prospectBusinesses.notes,
        sourceUrl: prospectBusinesses.sourceUrl,
        createdAt: prospectBusinesses.createdAt,
        updatedAt: prospectBusinesses.updatedAt,
        category: {
          id: categories.id,
          name: categories.name,
          description: categories.description,
          icon: categories.icon,
          createdAt: categories.createdAt,
        },
      })
      .from(prospectBusinesses)
      .leftJoin(categories, eq(prospectBusinesses.categoryId, categories.id))
      .$dynamic();

    if (filters?.categoryId) {
      query = query.where(eq(prospectBusinesses.categoryId, filters.categoryId));
    }
    if (filters?.outreachStatus) {
      query = query.where(eq(prospectBusinesses.outreachStatus, filters.outreachStatus));
    }

    const results = await query.orderBy(prospectBusinesses.createdAt);
    return results as ProspectBusinessWithCategory[];
  }

  async getProspectBusiness(id: string): Promise<ProspectBusiness | undefined> {
    const [prospect] = await db.select().from(prospectBusinesses).where(eq(prospectBusinesses.id, id));
    return prospect;
  }

  async getProspectByWebsite(website: string): Promise<ProspectBusiness | undefined> {
    const [prospect] = await db
      .select()
      .from(prospectBusinesses)
      .where(eq(prospectBusinesses.website, website))
      .limit(1);
    return prospect;
  }

  async createProspectFromIngestion(data: {
    businessName: string;
    categoryId: string;
    address: string | null;
    website: string | null;
    imageUrl: string | null;
    sourceUrl: string;
    notes: string | null;
  }): Promise<ProspectBusiness> {
    const [prospect] = await db
      .insert(prospectBusinesses)
      .values({
        businessName: data.businessName,
        categoryId: data.categoryId,
        address: data.address,
        website: data.website,
        imageUrl: data.imageUrl,
        outreachStatus: 'not_contacted',
        sourceUrl: data.sourceUrl,
        notes: data.notes,
      })
      .returning();
    return prospect;
  }

  async updateProspectBusiness(id: string, data: Partial<InsertProspectBusiness>): Promise<ProspectBusiness | undefined> {
    const [updated] = await db
      .update(prospectBusinesses)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(prospectBusinesses.id, id))
      .returning();
    return updated;
  }

  async getProspectActivities(prospectBusinessId: string): Promise<ActivityWithCategory[]> {
    const results = await db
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
        featured: activities.featured,
        featuredUntil: activities.featuredUntil,
        isPaid: activities.isPaid,
        price: activities.price,
        businessEntityId: activities.businessEntityId,
        prospectBusinessId: activities.prospectBusinessId,
        revenueSharePercent: activities.revenueSharePercent,
        status: activities.status,
        submittedByUserId: activities.submittedByUserId,
        approvedByUserId: activities.approvedByUserId,
        publishedAt: activities.publishedAt,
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
      .leftJoin(categories, eq(activities.categoryId, categories.id))
      .where(eq(activities.prospectBusinessId, prospectBusinessId));

    return results as ActivityWithCategory[];
  }

  async getClaimableProspects(filters?: { categoryId?: string; search?: string }): Promise<ProspectBusinessWithCategory[]> {
    let query = db
      .select({
        id: prospectBusinesses.id,
        businessName: prospectBusinesses.businessName,
        categoryId: prospectBusinesses.categoryId,
        address: prospectBusinesses.address,
        contactEmail: prospectBusinesses.contactEmail,
        contactPhone: prospectBusinesses.contactPhone,
        website: prospectBusinesses.website,
        outreachStatus: prospectBusinesses.outreachStatus,
        notes: prospectBusinesses.notes,
        sourceUrl: prospectBusinesses.sourceUrl,
        claimToken: prospectBusinesses.claimToken,
        claimStatus: prospectBusinesses.claimStatus,
        claimInitiatedAt: prospectBusinesses.claimInitiatedAt,
        claimedByUserId: prospectBusinesses.claimedByUserId,
        createdAt: prospectBusinesses.createdAt,
        updatedAt: prospectBusinesses.updatedAt,
        category: {
          id: categories.id,
          name: categories.name,
          description: categories.description,
          icon: categories.icon,
          createdAt: categories.createdAt,
        },
      })
      .from(prospectBusinesses)
      .leftJoin(categories, eq(prospectBusinesses.categoryId, categories.id))
      .where(
        and(
          or(
            eq(prospectBusinesses.outreachStatus, 'not_contacted'),
            eq(prospectBusinesses.outreachStatus, 'contacted')
          ),
          or(
            isNull(prospectBusinesses.claimStatus),
            eq(prospectBusinesses.claimStatus, 'failed')
          )
        )
      )
      .$dynamic();

    if (filters?.categoryId) {
      query = query.where(eq(prospectBusinesses.categoryId, filters.categoryId));
    }

    if (filters?.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      query = query.where(
        or(
          sql`LOWER(${prospectBusinesses.businessName}) LIKE ${searchTerm}`,
          sql`LOWER(${prospectBusinesses.address}) LIKE ${searchTerm}`
        )
      );
    }

    const results = await query.orderBy(prospectBusinesses.businessName);
    return results as ProspectBusinessWithCategory[];
  }

  async initiateProspectClaim(prospectId: string, userId: string | null, claimToken: string): Promise<ProspectBusiness | undefined> {
    const result = await db
      .update(prospectBusinesses)
      .set({
        claimToken,
        claimStatus: 'pending_verification',
        claimInitiatedAt: new Date().toISOString(),
        claimedByUserId: userId,
        updatedAt: new Date(),
      })
      .where(eq(prospectBusinesses.id, prospectId))
      .returning();

    return result[0];
  }

  async verifyProspectClaim(token: string): Promise<ProspectBusiness | undefined> {
    const result = await db
      .update(prospectBusinesses)
      .set({
        claimStatus: 'verified',
        outreachStatus: 'converted',
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(prospectBusinesses.claimToken, token),
          eq(prospectBusinesses.claimStatus, 'pending_verification')
        )
      )
      .returning();

    return result[0];
  }

  async convertProspectToPartner(prospectId: string, userId: string): Promise<{ businessEntity: BusinessEntity; updatedActivities: number }> {
    // Execute entire conversion in a transaction for atomicity
    return await db.transaction(async (tx) => {
      // Get the prospect
      const [prospect] = await tx
        .select()
        .from(prospectBusinesses)
        .where(eq(prospectBusinesses.id, prospectId))
        .limit(1);

      if (!prospect) {
        throw new Error('Prospect business not found');
      }

      // Check if business entity already exists for this user
      const [existingEntity] = await tx
        .select()
        .from(businessEntities)
        .where(eq(businessEntities.userId, userId))
        .limit(1);

      let businessEntity: BusinessEntity;
      
      if (existingEntity) {
        businessEntity = existingEntity;
        console.log(`[CONVERT] Using existing business entity: ${businessEntity.id}`);
      } else {
        // Create new business entity
        const [newEntity] = await tx
          .insert(businessEntities)
          .values({
            userId,
            businessName: prospect.businessName,
            businessType: 'Other', // Default, can be updated later
            location: prospect.address || 'Not specified',
            website: prospect.website || undefined,
            contactEmail: prospect.contactEmail || undefined,
            contactPhone: prospect.contactPhone || undefined,
            isActive: true,
          })
          .returning();
        
        businessEntity = newEntity;
        console.log(`[CONVERT] Created business entity: ${businessEntity.id} for user ${userId}`);
      }

      // Update user to be a business user (within transaction)
      await tx
        .update(users)
        .set({ isBusiness: true })
        .where(eq(users.id, userId));

      // Bulk update all activities linked to this prospect in one atomic query
      // Use returning to get accurate count of actually updated rows
      const updatedActivities = await tx
        .update(activities)
        .set({
          businessEntityId: businessEntity.id,
          prospectBusinessId: null,
          updatedAt: new Date(),
        })
        .where(eq(activities.prospectBusinessId, prospectId))
        .returning({ id: activities.id });

      console.log(`[CONVERT] ✅ Converted ${updatedActivities.length} activities from prospect ${prospectId} to partner business ${businessEntity.id}`);

      return {
        businessEntity,
        updatedActivities: updatedActivities.length,
      };
    });
  }

  async getProspectByClaimToken(token: string): Promise<ProspectBusiness | undefined> {
    const result = await db
      .select()
      .from(prospectBusinesses)
      .where(eq(prospectBusinesses.claimToken, token))
      .limit(1);

    return result[0];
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

  async getPartnerRedemptions(businessEntityId: string): Promise<PurchaseWithPackage[]> {
    const results = await db
      .select({
        purchase: purchases,
        package: packages,
      })
      .from(purchases)
      .leftJoin(packages, eq(purchases.packageId, packages.id))
      .where(eq(packages.businessEntityId, businessEntityId))
      .orderBy(sql`${purchases.createdAt} DESC`);

    return results.map(row => ({
      ...row.purchase,
      package: row.package!,
    }));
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

  // Partner Onboarding Session operations
  async createOnboardingSession(session: InsertPartnerOnboardingSession): Promise<PartnerOnboardingSession> {
    const [newSession] = await db.insert(partnerOnboardingSessions).values(session).returning();
    return newSession;
  }

  async getOnboardingSession(id: string): Promise<PartnerOnboardingSession | undefined> {
    const result = await db
      .select()
      .from(partnerOnboardingSessions)
      .where(eq(partnerOnboardingSessions.id, id));
    return result.at(0);
  }

  async getOnboardingSessionByToken(token: string): Promise<PartnerOnboardingSession | undefined> {
    const result = await db
      .select()
      .from(partnerOnboardingSessions)
      .where(eq(partnerOnboardingSessions.token, token));
    return result.at(0);
  }

  async updateOnboardingSession(id: string, session: Partial<InsertPartnerOnboardingSession>): Promise<PartnerOnboardingSession | undefined> {
    const updateData = Object.fromEntries(
      Object.entries(session).filter(([_, v]) => v !== undefined)
    );
    
    const [updated] = await db
      .update(partnerOnboardingSessions)
      .set(updateData)
      .where(eq(partnerOnboardingSessions.id, id))
      .returning();
    return updated;
  }

  async deleteOnboardingSession(id: string): Promise<void> {
    await db.delete(partnerOnboardingSessions).where(eq(partnerOnboardingSessions.id, id));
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

  // Partner Payout operations
  async getPayoutsByBusinessId(businessEntityId: string): Promise<PartnerPayoutWithDetails[]> {
    const results = await db
      .select()
      .from(partnerPayouts)
      .leftJoin(businessEntities, eq(partnerPayouts.businessEntityId, businessEntities.id))
      .leftJoin(purchases, eq(partnerPayouts.purchaseId, purchases.id))
      .where(eq(partnerPayouts.businessEntityId, businessEntityId))
      .orderBy(sql`${partnerPayouts.createdAt} DESC`);

    return results.map(row => ({
      ...row.partner_payouts,
      businessEntity: row.business_entities!,
      purchase: row.purchases || null,
    }));
  }

  async getAllPayouts(status?: string): Promise<PartnerPayoutWithDetails[]> {
    let query = db
      .select()
      .from(partnerPayouts)
      .leftJoin(businessEntities, eq(partnerPayouts.businessEntityId, businessEntities.id))
      .leftJoin(purchases, eq(partnerPayouts.purchaseId, purchases.id))
      .orderBy(sql`${partnerPayouts.createdAt} DESC`);

    if (status) {
      query = query.where(eq(partnerPayouts.status, status)) as any;
    }

    const results = await query;
    
    return results.map(row => ({
      ...row.partner_payouts,
      businessEntity: row.business_entities!,
      purchase: row.purchases || null,
    }));
  }

  async getPayout(id: string): Promise<PartnerPayout | undefined> {
    const [payout] = await db.select().from(partnerPayouts).where(eq(partnerPayouts.id, id));
    return payout;
  }

  async getPayoutByPurchaseId(purchaseId: string): Promise<PartnerPayout | null> {
    const [payout] = await db
      .select()
      .from(partnerPayouts)
      .where(eq(partnerPayouts.purchaseId, purchaseId))
      .limit(1);
    return payout || null;
  }

  async createPayout(payout: InsertPartnerPayout): Promise<PartnerPayout> {
    const [newPayout] = await db
      .insert(partnerPayouts)
      .values(payout)
      .returning();
    return newPayout;
  }

  async updatePayoutStatus(
    id: string,
    status: string,
    payoutDate?: Date,
    payoutMethod?: string,
    notes?: string
  ): Promise<PartnerPayout | undefined> {
    const updateData: any = {
      status,
      updatedAt: new Date(),
    };

    if (payoutDate) updateData.payoutDate = payoutDate;
    if (payoutMethod) updateData.payoutMethod = payoutMethod;
    if (notes) updateData.notes = notes;

    const [updated] = await db
      .update(partnerPayouts)
      .set(updateData)
      .where(eq(partnerPayouts.id, id))
      .returning();
    return updated;
  }

  async getBusinessPendingPayoutAmount(businessEntityId: string): Promise<number> {
    const result = await db
      .select({
        total: sql<number>`COALESCE(SUM(${partnerPayouts.amount}), 0)`,
      })
      .from(partnerPayouts)
      .where(
        and(
          eq(partnerPayouts.businessEntityId, businessEntityId),
          eq(partnerPayouts.status, 'pending')
        )
      );

    return Number(result[0]?.total || 0);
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

  // Completed Dates operations
  async getCompletedDatesByUserId(userId: string): Promise<CompletedDateWithActivity[]> {
    const results = await db
      .select({
        completedDate: completedDates,
        activity: activities,
      })
      .from(completedDates)
      .leftJoin(activities, eq(completedDates.activityId, activities.id))
      .where(eq(completedDates.userId, userId))
      .orderBy(sql`${completedDates.completedAt} DESC`);

    return results.map(r => ({
      ...r.completedDate,
      activity: r.activity!,
    }));
  }

  async getCompletedDate(id: string): Promise<CompletedDate | undefined> {
    const [result] = await db.select().from(completedDates).where(eq(completedDates.id, id));
    return result;
  }

  async createCompletedDate(completedDate: InsertCompletedDate): Promise<CompletedDate> {
    const [result] = await db.insert(completedDates).values(completedDate).returning();
    return result;
  }

  async deleteCompletedDate(id: string): Promise<void> {
    await db.delete(completedDates).where(eq(completedDates.id, id));
  }

  // Challenge operations
  async getChallenges(): Promise<Challenge[]> {
    return db.select().from(challenges).orderBy(sql`${challenges.startDate} DESC`);
  }

  async getActiveChallenges(): Promise<Challenge[]> {
    const now = new Date();
    return db
      .select()
      .from(challenges)
      .where(
        and(
          eq(challenges.isActive, true),
          sql`${challenges.startDate} <= ${now}`,
          sql`${challenges.endDate} >= ${now}`
        )
      )
      .orderBy(challenges.startDate);
  }

  async getChallenge(id: string): Promise<Challenge | undefined> {
    const [result] = await db.select().from(challenges).where(eq(challenges.id, id));
    return result;
  }

  async createChallenge(challenge: InsertChallenge): Promise<Challenge> {
    const [result] = await db.insert(challenges).values(challenge).returning();
    return result;
  }

  async updateChallenge(id: string, challenge: Partial<InsertChallenge>): Promise<Challenge | undefined> {
    const [result] = await db
      .update(challenges)
      .set(challenge)
      .where(eq(challenges.id, id))
      .returning();
    return result;
  }

  async deleteChallenge(id: string): Promise<void> {
    await db.delete(challenges).where(eq(challenges.id, id));
  }

  // User Challenge operations
  async getUserChallenges(userId: string): Promise<UserChallengeWithChallenge[]> {
    const results = await db
      .select({
        userChallenge: userChallenges,
        challenge: challenges,
      })
      .from(userChallenges)
      .leftJoin(challenges, eq(userChallenges.challengeId, challenges.id))
      .where(eq(userChallenges.userId, userId))
      .orderBy(sql`${userChallenges.createdAt} DESC`);

    return results.map(r => ({
      ...r.userChallenge,
      challenge: r.challenge!,
    }));
  }

  async getUserChallenge(userId: string, challengeId: string): Promise<UserChallenge | undefined> {
    const [result] = await db
      .select()
      .from(userChallenges)
      .where(and(eq(userChallenges.userId, userId), eq(userChallenges.challengeId, challengeId)));
    return result;
  }

  async createUserChallenge(userChallenge: InsertUserChallenge): Promise<UserChallenge> {
    const [result] = await db.insert(userChallenges).values(userChallenge).returning();
    return result;
  }

  async updateUserChallengeProgress(id: string, progress: number, isCompleted: boolean): Promise<UserChallenge | undefined> {
    const [result] = await db
      .update(userChallenges)
      .set({
        progress,
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      })
      .where(eq(userChallenges.id, id))
      .returning();
    return result;
  }

  // Badge operations
  async getBadges(): Promise<Badge[]> {
    return db.select().from(badges).where(eq(badges.isActive, true)).orderBy(badges.name);
  }

  async getBadge(id: string): Promise<Badge | undefined> {
    const [result] = await db.select().from(badges).where(eq(badges.id, id));
    return result;
  }

  async createBadge(badge: InsertBadge): Promise<Badge> {
    const [result] = await db.insert(badges).values(badge).returning();
    return result;
  }

  async updateBadge(id: string, badge: Partial<InsertBadge>): Promise<Badge | undefined> {
    const [result] = await db.update(badges).set(badge).where(eq(badges.id, id)).returning();
    return result;
  }

  async deleteBadge(id: string): Promise<void> {
    await db.delete(badges).where(eq(badges.id, id));
  }

  // User Badge operations
  async getUserBadges(userId: string): Promise<UserBadgeWithBadge[]> {
    const results = await db
      .select({
        userBadge: userBadges,
        badge: badges,
      })
      .from(userBadges)
      .leftJoin(badges, eq(userBadges.badgeId, badges.id))
      .where(eq(userBadges.userId, userId))
      .orderBy(sql`${userBadges.earnedAt} DESC`);

    return results.map(r => ({
      ...r.userBadge,
      badge: r.badge!,
    }));
  }

  async awardBadge(userId: string, badgeId: string): Promise<UserBadge> {
    const [result] = await db.insert(userBadges).values({ userId, badgeId }).returning();
    return result;
  }

  async hasUserEarnedBadge(userId: string, badgeId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(userBadges)
      .where(and(eq(userBadges.userId, userId), eq(userBadges.badgeId, badgeId)));
    return !!result;
  }

  // Points operations
  async getUserPoints(userId: string): Promise<UserPoints | undefined> {
    const [result] = await db.select().from(userPoints).where(eq(userPoints.userId, userId));
    return result;
  }

  async getOrCreateUserPoints(userId: string): Promise<UserPoints> {
    let points = await this.getUserPoints(userId);
    if (!points) {
      const [newPoints] = await db
        .insert(userPoints)
        .values({ userId, totalPoints: 0, availablePoints: 0, lifetimeEarned: 0 })
        .returning();
      points = newPoints;
    }
    return points;
  }

  async addPoints(userId: string, amount: number, reason: string, relatedId?: string): Promise<PointsTransaction> {
    const [transaction] = await db
      .insert(pointsTransactions)
      .values({ userId, amount, reason, relatedId })
      .returning();

    await db
      .update(userPoints)
      .set({
        totalPoints: sql`${userPoints.totalPoints} + ${amount}`,
        availablePoints: sql`${userPoints.availablePoints} + ${amount}`,
        lifetimeEarned: sql`${userPoints.lifetimeEarned} + ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(userPoints.userId, userId));

    return transaction;
  }

  async spendPoints(userId: string, amount: number, reason: string): Promise<PointsTransaction> {
    const [transaction] = await db
      .insert(pointsTransactions)
      .values({ userId, amount: -amount, reason })
      .returning();

    await db
      .update(userPoints)
      .set({
        availablePoints: sql`${userPoints.availablePoints} - ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(userPoints.userId, userId));

    return transaction;
  }

  async getPointsTransactions(userId: string): Promise<PointsTransaction[]> {
    return db
      .select()
      .from(pointsTransactions)
      .where(eq(pointsTransactions.userId, userId))
      .orderBy(sql`${pointsTransactions.createdAt} DESC`);
  }

  // Streak operations
  async getCoupleStreak(userId: string): Promise<CoupleStreak | undefined> {
    const [result] = await db.select().from(coupleStreaks).where(eq(coupleStreaks.userId, userId));
    return result;
  }

  async getOrCreateStreak(userId: string): Promise<CoupleStreak> {
    let streak = await this.getCoupleStreak(userId);
    if (!streak) {
      const [newStreak] = await db
        .insert(coupleStreaks)
        .values({ userId, currentStreak: 0, longestStreak: 0 })
        .returning();
      streak = newStreak;
    }
    return streak;
  }

  async updateStreak(userId: string, currentStreak: number, longestStreak: number): Promise<CoupleStreak | undefined> {
    const [result] = await db
      .update(coupleStreaks)
      .set({
        currentStreak,
        longestStreak,
        lastDateAt: new Date(),
        streakStartedAt: currentStreak === 1 ? new Date() : sql`${coupleStreaks.streakStartedAt}`,
        updatedAt: new Date(),
      })
      .where(eq(coupleStreaks.userId, userId))
      .returning();
    return result;
  }

  // Itinerary operations
  async getItineraries(userId: string): Promise<Itinerary[]> {
    return db
      .select()
      .from(itineraries)
      .where(eq(itineraries.userId, userId))
      .orderBy(sql`${itineraries.createdAt} DESC`);
  }

  async getPublicItineraries(): Promise<Itinerary[]> {
    return db
      .select()
      .from(itineraries)
      .where(eq(itineraries.isPublic, true))
      .orderBy(sql`${itineraries.createdAt} DESC`);
  }

  async getItinerary(id: string): Promise<ItineraryWithStops | undefined> {
    const [itinerary] = await db.select().from(itineraries).where(eq(itineraries.id, id));
    if (!itinerary) return undefined;

    const stopsData = await db
      .select({
        stop: itineraryStops,
        activity: activities,
      })
      .from(itineraryStops)
      .leftJoin(activities, eq(itineraryStops.activityId, activities.id))
      .where(eq(itineraryStops.itineraryId, id))
      .orderBy(itineraryStops.sortOrder);

    const stops = stopsData.map(s => ({
      ...s.stop,
      activity: s.activity || undefined,
    }));

    return { ...itinerary, stops };
  }

  async createItinerary(itinerary: InsertItinerary): Promise<Itinerary> {
    const [result] = await db.insert(itineraries).values(itinerary).returning();
    return result;
  }

  async updateItinerary(id: string, itinerary: Partial<InsertItinerary>): Promise<Itinerary | undefined> {
    const [result] = await db
      .update(itineraries)
      .set({ ...itinerary, updatedAt: new Date() })
      .where(eq(itineraries.id, id))
      .returning();
    return result;
  }

  async deleteItinerary(id: string): Promise<void> {
    await db.delete(itineraries).where(eq(itineraries.id, id));
  }

  // Itinerary Stop operations
  async createItineraryStop(stop: InsertItineraryStop): Promise<ItineraryStop> {
    const [result] = await db.insert(itineraryStops).values(stop).returning();
    return result;
  }

  async updateItineraryStop(id: string, stop: Partial<InsertItineraryStop>): Promise<ItineraryStop | undefined> {
    const [result] = await db
      .update(itineraryStops)
      .set(stop)
      .where(eq(itineraryStops.id, id))
      .returning();
    return result;
  }

  async deleteItineraryStop(id: string): Promise<void> {
    await db.delete(itineraryStops).where(eq(itineraryStops.id, id));
  }

  // Subscription operations
  async getSubscription(userId: string): Promise<Subscription | undefined> {
    const [result] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return result;
  }

  async createSubscription(subscription: InsertSubscription): Promise<Subscription> {
    const [result] = await db.insert(subscriptions).values(subscription).returning();
    return result;
  }

  async updateSubscription(userId: string, subscription: Partial<InsertSubscription>): Promise<Subscription | undefined> {
    const [result] = await db
      .update(subscriptions)
      .set({ ...subscription, updatedAt: new Date() })
      .where(eq(subscriptions.userId, userId))
      .returning();
    return result;
  }

  async isUserPremium(userId: string): Promise<boolean> {
    const launchDate = new Date('2026-02-01T00:00:00Z');
    const now = new Date();
    
    if (now < launchDate) {
      return true;
    }
    
    const [result] = await db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, 'active'), eq(subscriptions.tier, 'premium')));
    return !!result;
  }

  // Referral operations
  async getReferralsByReferrerId(referrerId: string): Promise<Referral[]> {
    return db
      .select()
      .from(referrals)
      .where(eq(referrals.referrerId, referrerId))
      .orderBy(sql`${referrals.createdAt} DESC`);
  }

  async getReferralByCode(code: string): Promise<Referral | undefined> {
    const [result] = await db.select().from(referrals).where(eq(referrals.referralCode, code));
    return result;
  }

  async createReferral(referral: InsertReferral): Promise<Referral> {
    const [result] = await db.insert(referrals).values(referral).returning();
    return result;
  }

  async completeReferral(code: string, referredUserId: string): Promise<Referral | undefined> {
    const [result] = await db
      .update(referrals)
      .set({
        referredUserId,
        status: 'completed',
        completedAt: new Date(),
      })
      .where(eq(referrals.referralCode, code))
      .returning();
    return result;
  }

  // Mystery Date operations
  async getMysteryDatesByUserId(userId: string): Promise<MysteryDate[]> {
    return db
      .select()
      .from(mysteryDates)
      .where(eq(mysteryDates.userId, userId))
      .orderBy(sql`${mysteryDates.createdAt} DESC`);
  }

  async getMysteryDate(id: string): Promise<MysteryDate | undefined> {
    const [result] = await db.select().from(mysteryDates).where(eq(mysteryDates.id, id));
    return result;
  }

  async createMysteryDate(mysteryDate: InsertMysteryDate): Promise<MysteryDate> {
    const [result] = await db.insert(mysteryDates).values(mysteryDate).returning();
    return result;
  }

  async revealMysteryDate(id: string): Promise<MysteryDate | undefined> {
    const [result] = await db
      .update(mysteryDates)
      .set({
        isRevealed: true,
        revealedAt: new Date().toISOString(),
      })
      .where(eq(mysteryDates.id, id))
      .returning();
    return result;
  }

  async updateMysteryDateItinerary(id: string, itineraryId: string): Promise<MysteryDate | undefined> {
    const [result] = await db
      .update(mysteryDates)
      .set({
        itineraryId,
        isRevealed: true,
        revealedAt: new Date().toISOString(),
      })
      .where(eq(mysteryDates.id, id))
      .returning();
    return result;
  }

  async deleteMysteryDate(id: string, userId: string): Promise<void> {
    const mysteryDate = await this.getMysteryDate(id);
    if (!mysteryDate) {
      throw new Error("Mystery date not found");
    }
    if (mysteryDate.userId !== userId) {
      throw new Error("Not authorized to delete this mystery date");
    }

    if (mysteryDate.itineraryId) {
      await db.delete(itineraryStops).where(eq(itineraryStops.itineraryId, mysteryDate.itineraryId));
      await db.delete(itineraries).where(eq(itineraries.id, mysteryDate.itineraryId));
    }

    await db.delete(mysteryDates).where(eq(mysteryDates.id, id));
  }

  // Notification operations
  async getNotificationsByUserId(userId: string): Promise<Notification[]> {
    return db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(sql`${notifications.createdAt} DESC`);
  }

  async getUnreadNotifications(userId: string): Promise<Notification[]> {
    return db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
      .orderBy(sql`${notifications.createdAt} DESC`);
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [result] = await db.insert(notifications).values(notification).returning();
    return result;
  }

  async markNotificationAsRead(id: string): Promise<Notification | undefined> {
    const [result] = await db
      .update(notifications)
      .set({
        isRead: true,
        readAt: new Date(),
      })
      .where(eq(notifications.id, id))
      .returning();
    return result;
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({
        isRead: true,
        readAt: new Date(),
      })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  }

  get db() {
    return db;
  }

  async createItineraryInTransaction(tx: any, itinerary: InsertItinerary): Promise<Itinerary> {
    const [result] = await tx.insert(itineraries).values(itinerary).returning();
    return result;
  }

  async createItineraryStopsBatch(tx: any, stops: InsertItineraryStop[]): Promise<void> {
    if (stops.length > 0) {
      await tx.insert(itineraryStops).values(stops);
    }
  }

  async updateMysteryDateItineraryInTransaction(tx: any, id: string, itineraryId: string): Promise<MysteryDate> {
    const [result] = await tx
      .update(mysteryDates)
      .set({
        itineraryId,
        isRevealed: true,
        revealedAt: new Date().toISOString(),
      })
      .where(eq(mysteryDates.id, id))
      .returning();
    return result;
  }

  async getItineraryInTransaction(tx: any, id: string): Promise<ItineraryWithStops | undefined> {
    const itinerary = await tx
      .select()
      .from(itineraries)
      .where(eq(itineraries.id, id))
      .limit(1);

    if (!itinerary || itinerary.length === 0) {
      return undefined;
    }

    const stopsData = await tx
      .select({
        stop: itineraryStops,
        activity: activities,
      })
      .from(itineraryStops)
      .leftJoin(activities, eq(itineraryStops.activityId, activities.id))
      .where(eq(itineraryStops.itineraryId, id))
      .orderBy(itineraryStops.sortOrder);

    const stops = stopsData.map((s: any) => ({
      ...s.stop,
      activity: s.activity || undefined,
    }));

    return {
      ...itinerary[0],
      stops,
    };
  }

  // Ingestion operations
  async createIngestionJob(job: InsertIngestionJob): Promise<IngestionJob> {
    const [result] = await db.insert(ingestionJobs).values(job).returning();
    return result;
  }

  async batchCreateIngestionJobs(jobs: InsertIngestionJob[]): Promise<{ created: number; duplicates: number }> {
    if (jobs.length === 0) return { created: 0, duplicates: 0 };
    
    try {
      const results = await db.insert(ingestionJobs).values(jobs).onConflictDoNothing().returning();
      return { created: results.length, duplicates: jobs.length - results.length };
    } catch (error) {
      // If batch fails, fall back to sequential with error handling
      let created = 0;
      let duplicates = 0;
      for (const job of jobs) {
        try {
          await db.insert(ingestionJobs).values(job).returning();
          created++;
        } catch (e) {
          // Assume duplicate
          duplicates++;
        }
      }
      return { created, duplicates };
    }
  }

  async getIngestionJobsByStatus(status: string): Promise<IngestionJob[]> {
    return await db
      .select()
      .from(ingestionJobs)
      .where(eq(ingestionJobs.status, status))
      .orderBy(ingestionJobs.createdAt);
  }

  async getIngestionJobStats(): Promise<{ total: number; pending: number; processing: number; completed: number; failed: number }> {
    const result = await db
      .select({
        status: ingestionJobs.status,
        count: sql<number>`count(*)::int`,
      })
      .from(ingestionJobs)
      .groupBy(ingestionJobs.status);

    const stats = { total: 0, pending: 0, processing: 0, completed: 0, failed: 0 };
    for (const row of result) {
      const count = Number(row.count);
      stats.total += count;
      if (row.status === 'pending') stats.pending = count;
      else if (row.status === 'processing') stats.processing = count;
      else if (row.status === 'completed') stats.completed = count;
      else if (row.status === 'failed') stats.failed = count;
    }
    return stats;
  }

  async updateIngestionJob(id: string, updates: Partial<InsertIngestionJob>): Promise<IngestionJob | undefined> {
    const [result] = await db
      .update(ingestionJobs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(ingestionJobs.id, id))
      .returning();
    return result;
  }

  async createIngestionResult(result: InsertIngestionResult): Promise<IngestionResult> {
    const [created] = await db.insert(ingestionResults).values(result).returning();
    return created;
  }

  async getIngestionResultsByJobId(jobId: string): Promise<IngestionResult[]> {
    return await db
      .select()
      .from(ingestionResults)
      .where(eq(ingestionResults.jobId, jobId))
      .orderBy(ingestionResults.createdAt);
  }

  async getIngestionJob(id: string): Promise<IngestionJob | undefined> {
    const [job] = await db
      .select()
      .from(ingestionJobs)
      .where(eq(ingestionJobs.id, id))
      .limit(1);
    return job;
  }

  async getIngestionResultsByStatus(status: string, limit?: number): Promise<IngestionResult[]> {
    const query = db
      .select()
      .from(ingestionResults)
      .where(eq(ingestionResults.status, status))
      .orderBy(ingestionResults.createdAt);
    
    if (limit) {
      return await query.limit(limit);
    }
    
    return await query;
  }

  async updateIngestionResult(id: string, updates: Partial<InsertIngestionResult>): Promise<IngestionResult | undefined> {
    const [result] = await db
      .update(ingestionResults)
      .set(updates)
      .where(eq(ingestionResults.id, id))
      .returning();
    return result;
  }

  async countIngestionResultsByStatus(status: string | null): Promise<number> {
    if (status === null) {
      // Count all results
      const [result] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(ingestionResults);
      const count = Number(result.count);
      console.log(`[COUNT] Total ingestion results: ${count} (type: ${typeof result.count}, raw: ${result.count})`);
      return count;
    }
    
    // Count by specific status
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(ingestionResults)
      .where(eq(ingestionResults.status, status));
    const count = Number(result.count);
    console.log(`[COUNT] Status '${status}': ${count} (type: ${typeof result.count}, raw: ${result.count})`);
    return count;
  }

  // Activity Report operations
  async createActivityReport(report: InsertActivityReport): Promise<ActivityReport> {
    const [newReport] = await db.insert(activityReports).values(report).returning();
    return newReport;
  }

  async getActivityReports(status?: string): Promise<ActivityReportWithActivity[]> {
    let query = db.select().from(activityReports) as any;
    if (status) {
      query = query.where(eq(activityReports.status, status));
    }
    const reports = await query.orderBy(activityReports.createdAt) as ActivityReport[];
    
    // Enrich with activity and user data
    const enriched: ActivityReportWithActivity[] = await Promise.all(
      reports.map(async (report) => {
        const activity = await this.getActivity(report.activityId);
        const user = await this.getUser(report.userId);
        return {
          ...report,
          activity: activity || { 
            id: report.activityId, 
            title: 'Deleted Activity',
            description: '',
            categoryId: '',
            location: '',
            createdAt: null,
            updatedAt: null,
            category: { id: '', name: '', icon: '', createdAt: null },
          } as ActivityWithCategory,
          user: user ? { 
            id: user.id, 
            firstName: user.firstName || '', 
            lastName: user.lastName || '', 
            email: user.email || '' 
          } : { 
            id: report.userId, 
            firstName: '', 
            lastName: '', 
            email: '' 
          },
        };
      })
    );
    return enriched;
  }

  async updateActivityReportStatus(id: string, status: string): Promise<ActivityReport | undefined> {
    const [report] = await db
      .update(activityReports)
      .set({ status })
      .where(eq(activityReports.id, id))
      .returning();
    return report;
  }
}

export const storage = new DatabaseStorage();
