// From javascript_log_in_with_replit blueprint and javascript_stripe blueprint and javascript_object_storage blueprint
import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { eq, and, inArray, sql } from "drizzle-orm";
import { purchases, activities, activityCompletions, activityPurchases, collectionTips } from "@shared/schema";
import { setupAuth, isAuthenticated, isAdmin, isBusiness } from "./replitAuth";
import { insertCategorySchema, insertActivitySchema, insertFavoriteSchema, insertPackageFavoriteSchema, insertWishlistSchema, insertActivityCollectionSchema, insertReviewSchema, insertPackageSchema, insertGiftSchema, insertSuggestionSchema, insertPartnerContactSchema, insertPartnershipTierSchema, insertProspectBusinessSchema, updateUserProfileSchema, insertActivityReportSchema, type Category, type UpsertUser, type ActivityReportWithActivity, type InsertIngestionJob } from "@shared/schema";
import Stripe from "stripe";
import { Resend } from "resend";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { calculateDistance } from "./utils/distance";
import { geocodeLocation } from "./utils/geocoding";
import { z } from "zod";
import * as aiService from "./ai-service";
import { activitiesRouter } from "./routes/activities";
import { packagesRouter } from "./routes/packages";
import { partnerAnalyticsRouter } from "./routes/partner-analytics";
import { partnerCampaignsRouter } from "./routes/partner-campaigns";
import { partnerMessagingRouter } from "./routes/partner-messaging";
import { partnerMilestonesRouter } from "./routes/partner-milestones";
import { partnershipTiersRouter } from "./routes/partnership-tiers";
import { partnerOnboardingRouter } from "./routes/partner-onboarding";
import { partnerDashboardSimpleRouter } from "./routes/partner-dashboard-simple";
import { verifyRecaptcha } from "./utils/recaptcha";
import { seed } from "./seed";
import { getBusinessPhoto, getBusinessPhotos } from "./utils/googlePlaces";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Initialize activity_reports table (for production where migrations don't auto-run)
  // This ensures the table exists before any report is submitted
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS activity_reports (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR,
        activity_id VARCHAR NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
        report_type VARCHAR(50) NOT NULL,
        description TEXT,
        status VARCHAR(20) DEFAULT 'pending' NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_activity_reports_activity ON activity_reports(activity_id)`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_activity_reports_status ON activity_reports(status)`);
    console.log("[Server Startup] activity_reports table initialized with proper constraints");
  } catch (error) {
    console.log("[Server Startup] activity_reports table already exists or initialization skipped");
  }

  // Debug endpoint to diagnose auth issues (Safari debugging)
  app.get('/api/debug/auth', async (req: any, res) => {
    const authHeader = req.headers.authorization;
    const cookies = req.headers.cookie;
    const hasSession = !!req.session;
    const hasUser = !!req.user;
    
    const debugInfo = {
      timestamp: new Date().toISOString(),
      authentication: {
        hasAuthHeader: !!authHeader,
        authHeaderType: authHeader ? authHeader.split(' ')[0] : null,
        authHeaderLength: authHeader ? authHeader.length : 0,
        hasCookies: !!cookies,
        cookieCount: cookies ? cookies.split(';').length : 0,
        hasSession: hasSession,
        sessionID: req.sessionID || null,
        hasUser: hasUser,
        userId: req.user?.claims?.sub || null,
      },
      request: {
        userAgent: req.headers['user-agent'],
        origin: req.headers.origin,
        referer: req.headers.referer,
      }
    };
    
    console.log('[Debug Auth] Endpoint called:', JSON.stringify(debugInfo, null, 2));
    res.json(debugInfo);
  });

  // Admin endpoint to create activity_reports table (for production setup)
  app.get('/api/admin/setup-reports-table', async (req: any, res) => {
    try {
      console.log('[Setup Reports Table] Creating activity_reports table...');
      
      // Create the table with raw SQL (safe - uses IF NOT EXISTS)
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS activity_reports (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id VARCHAR,
          activity_id VARCHAR NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
          report_type VARCHAR(50) NOT NULL,
          description TEXT,
          status VARCHAR(20) DEFAULT 'pending' NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);
      
      console.log('[Setup Reports Table] Table created, adding indexes...');
      
      // Create indexes
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS idx_activity_reports_activity ON activity_reports(activity_id)
      `);
      
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS idx_activity_reports_status ON activity_reports(status)
      `);
      
      console.log('[Setup Reports Table] Setup complete!');
      
      res.json({
        success: true,
        message: 'activity_reports table created successfully! You can now submit reports.',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('[Setup Reports Table] Error:', error);
      
      // Check if table already exists
      if (error instanceof Error && error.message.includes('already exists')) {
        return res.json({
          success: true,
          message: 'Table already exists - you are all set!',
          timestamp: new Date().toISOString()
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'Failed to create table',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Stripe initialization (from javascript_stripe blueprint)
  // Note: The app will still work without Stripe keys, but payment features won't be available
  let stripe: Stripe | null = null;
  const stripeKey = process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY;
  if (stripeKey) {
    stripe = new Stripe(stripeKey);
  } else {
    console.warn("⚠️ STRIPE_SECRET_KEY not found. Payment features will be unavailable.");
  }

  // Resend email initialization
  let resend: Resend | null = null;
  if (process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY);
  } else {
    console.warn("⚠️ RESEND_API_KEY not found. Email notifications will be unavailable.");
  }

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      console.log('🔍 User data being returned:', JSON.stringify(user, null, 2));
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User profile update route
  app.patch('/api/user/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = updateUserProfileSchema.parse(req.body);
      
      const updatedUser = await storage.updateUser(userId, validatedData);
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updatedUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid profile data", errors: error.errors });
      }
      console.error("Error updating user profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Profile picture upload URL endpoint
  app.post("/api/user/profile-image/upload-url", isAuthenticated, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Profile picture update endpoint
  app.put("/api/user/profile-image", isAuthenticated, async (req: any, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }
    const userId = req.user.claims.sub;
    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: userId,
          visibility: "public",
        },
      );
      
      if (!objectPath) {
        return res.status(400).json({ error: "Failed to set object permissions" });
      }

      // Update user's profile image URL
      const updatedUser = await storage.updateUser(userId, {
        profileImageUrl: objectPath,
      });

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ imageURL: objectPath, user: updatedUser });
    } catch (error) {
      console.error("Error updating profile image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Category routes
  app.get('/api/categories', async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // Mount modular route files
  app.use('/api/activities', activitiesRouter);
  app.use('/api/packages', packagesRouter);
  
  // Public partner routes
  app.use('/api/partnership-tiers', partnershipTiersRouter);
  app.use('/api/partner', partnerOnboardingRouter); // /contact and /checkout
  
  // Simplified partner dashboard routes
  app.use('/api/partner', partnerDashboardSimpleRouter); // /business, /tier, /redemptions
  
  // Partner Growth Suite routes (DEPRECATED - keeping for backwards compatibility)
  app.use('/api/partner/analytics', partnerAnalyticsRouter);
  app.use('/api/partner/campaigns', partnerCampaignsRouter);
  app.use('/api/partner', partnerMessagingRouter); // /messages and /announcements
  app.use('/api/partner', partnerMilestonesRouter); // /milestones and /goals

  // OLD Activity routes (now handled by activitiesRouter) - REMOVE THESE
  /*
  app.get('/api/activities', async (req, res) => {
    try {
      const categoryId = req.query.categoryId as string | undefined;
      const search = req.query.search as string | undefined;
      const priceRange = req.query.priceRange as string | undefined;
      const timeOfDay = req.query.timeOfDay as string | undefined;
      const duration = req.query.duration as string | undefined;
      const userLat = req.query.userLat as string | undefined;
      const userLon = req.query.userLon as string | undefined;
      const location = req.query.location as string | undefined;
      const radius = req.query.radius as string | undefined;
      
      let activities = await storage.getActivities({
        categoryId: categoryId || undefined,
        search: search || undefined,
        priceRange: priceRange || undefined,
        timeOfDay: timeOfDay || undefined,
        duration: duration || undefined,
      });
      
      // Determine coordinates to use for distance calculation
      let lat: number | null = null;
      let lon: number | null = null;
      
      // If location name is provided, geocode it
      if (location) {
        const geocodeResult = await geocodeLocation(location);
        if (geocodeResult) {
          lat = geocodeResult.latitude;
          lon = geocodeResult.longitude;
        }
      } 
      // Otherwise use user's current coordinates
      else if (userLat && userLon) {
        const parsedLat = parseFloat(userLat);
        const parsedLon = parseFloat(userLon);
        if (!isNaN(parsedLat) && !isNaN(parsedLon)) {
          lat = parsedLat;
          lon = parsedLon;
        }
      }
      
      // Calculate distance and filter/sort by proximity if coordinates are available
      if (lat !== null && lon !== null) {
        const radiusKm = radius ? parseFloat(radius) * 1.60934 : null; // Convert miles to km
        
        // Add distance property to each activity
        const activitiesWithDistance = activities.map(activity => {
          let distance = null;
          if (activity.latitude !== null && activity.latitude !== undefined && 
              activity.longitude !== null && activity.longitude !== undefined) {
            distance = calculateDistance(lat!, lon!, activity.latitude, activity.longitude);
          }
          // Check if featured status is still valid
          const isFeaturedNow = activity.featured && 
            (!activity.featuredUntil || new Date(activity.featuredUntil) > new Date());
          return {
            ...activity,
            distance,
            featured: isFeaturedNow,
          };
        });
        
        // Filter by radius if specified
        let filteredActivities = activitiesWithDistance;
        if (radiusKm) {
          filteredActivities = activitiesWithDistance.filter(activity => 
            activity.distance !== null && activity.distance <= radiusKm
          );
        }
        
        // Sort by featured first, then by distance
        filteredActivities.sort((a, b) => {
          // Featured activities come first
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          
          // Then sort by distance
          if (a.distance === null) return 1;
          if (b.distance === null) return -1;
          return a.distance - b.distance;
        });
        
        return res.json(filteredActivities);
      }
      
      // Even without location, sort featured first
      const activitiesWithFeatured = activities.map(activity => {
        const isFeaturedNow = activity.featured && 
          (!activity.featuredUntil || new Date(activity.featuredUntil) > new Date());
        return {
          ...activity,
          featured: isFeaturedNow,
        };
      });
      
      activitiesWithFeatured.sort((a, b) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return 0;
      });
      
      res.json(activitiesWithFeatured);
    } catch (error) {
      console.error("Error fetching activities:", error);
      res.status(500).json({ message: "Failed to fetch activities" });
    }
  });

  // Get featured activity
  app.get('/api/activities/featured', async (req, res) => {
    try {
      const featured = await storage.getFeaturedActivity();
      res.json(featured || null);
    } catch (error) {
      console.error("Error fetching featured activity:", error);
      res.status(500).json({ message: "Failed to fetch featured activity" });
    }
  });

  app.get('/api/activities/:id', async (req, res) => {
    try {
      const activity = await storage.getActivity(req.params.id);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      res.json(activity);
    } catch (error) {
      console.error("Error fetching activity:", error);
      res.status(500).json({ message: "Failed to fetch activity" });
    }
  });
  */
  // End OLD Activity routes

  // Favorite routes (protected)
  app.get('/api/favorites', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const favorites = await storage.getFavoritesByUserId(userId);
      res.json(favorites);
    } catch (error) {
      console.error("Error fetching favorites:", error);
      res.status(500).json({ message: "Failed to fetch favorites" });
    }
  });

  app.post('/api/favorites', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertFavoriteSchema.parse({
        ...req.body,
        userId,
      });
      
      const favorite = await storage.createFavorite(data);
      res.status(201).json(favorite);
    } catch (error) {
      console.error("Error creating favorite:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid favorite data" });
      }
      res.status(500).json({ message: "Failed to create favorite" });
    }
  });

  app.delete('/api/favorites/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteFavorite(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting favorite:", error);
      res.status(500).json({ message: "Failed to delete favorite" });
    }
  });

  // Activity Report routes
  app.post('/api/activity-reports', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertActivityReportSchema.parse({
        ...req.body,
        userId,
      });
      const report = await storage.createActivityReport(data);
      res.status(201).json(report);
    } catch (error) {
      console.error("Error creating report:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid report data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create report" });
    }
  });

  app.get('/api/activity-reports', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { status } = req.query;
      const reports = await storage.getActivityReports(status as string | undefined);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  app.patch('/api/activity-reports/:id/status', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { status } = req.body;
      if (!['pending', 'reviewed', 'resolved'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      const report = await storage.updateActivityReportStatus(req.params.id, status);
      res.json(report);
    } catch (error) {
      console.error("Error updating report:", error);
      res.status(500).json({ message: "Failed to update report" });
    }
  });

  // Package Favorite routes (protected)
  app.get('/api/package-favorites', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const packageFavorites = await storage.getPackageFavoritesByUserId(userId);
      res.json(packageFavorites);
    } catch (error) {
      console.error("Error fetching package favorites:", error);
      res.status(500).json({ message: "Failed to fetch package favorites" });
    }
  });

  app.post('/api/package-favorites', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertPackageFavoriteSchema.parse({
        ...req.body,
        userId,
      });
      
      const packageFavorite = await storage.createPackageFavorite(data);
      res.status(201).json(packageFavorite);
    } catch (error) {
      console.error("Error creating package favorite:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid package favorite data" });
      }
      res.status(500).json({ message: "Failed to create package favorite" });
    }
  });

  app.delete('/api/package-favorites/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deletePackageFavorite(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting package favorite:", error);
      res.status(500).json({ message: "Failed to delete package favorite" });
    }
  });

  // Wishlist routes
  app.get('/api/wishlist', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const [activityWishlist, packageWishlist] = await Promise.all([
        storage.getWishlistWithActivities(userId),
        storage.getWishlistWithPackages(userId),
      ]);
      res.json({ activities: activityWishlist, packages: packageWishlist });
    } catch (error) {
      console.error("Error fetching wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.get('/api/wishlist/share/:shareToken', async (req, res) => {
    try {
      const user = await storage.getUserByShareToken(req.params.shareToken);
      if (!user) {
        return res.status(404).json({ message: "Wishlist not found" });
      }
      const [activityWishlist, packageWishlist] = await Promise.all([
        storage.getWishlistWithActivities(user.id),
        storage.getWishlistWithPackages(user.id),
      ]);
      res.json({ activities: activityWishlist, packages: packageWishlist });
    } catch (error) {
      console.error("Error fetching public wishlist:", error);
      res.status(500).json({ message: "Failed to fetch wishlist" });
    }
  });

  app.post('/api/wishlist', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertWishlistSchema.parse({
        ...req.body,
        userId,
      });
      
      // Check for duplicates before adding
      const existingWishlist = await storage.getWishlistsByUserId(userId);
      const isDuplicate = existingWishlist.some(item => 
        (data.activityId && item.activityId === data.activityId) ||
        (data.packageId && item.packageId === data.packageId)
      );
      if (isDuplicate) {
        const itemType = data.activityId ? "Activity" : "Package";
        return res.status(409).json({ message: `${itemType} already in wishlist` });
      }
      
      const wishlistItem = await storage.createWishlist(data);
      res.status(201).json(wishlistItem);
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid wishlist data" });
      }
      res.status(500).json({ message: "Failed to add to wishlist" });
    }
  });

  app.patch('/api/wishlist/:id/notes', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { notes } = req.body;
      
      // Verify ownership
      const userWishlist = await storage.getWishlistsByUserId(userId);
      const item = userWishlist.find(w => w.id === req.params.id);
      if (!item) {
        return res.status(404).json({ message: "Wishlist item not found or unauthorized" });
      }
      
      const updated = await storage.updateWishlistNotes(req.params.id, notes || '');
      if (!updated) {
        return res.status(404).json({ message: "Wishlist item not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating wishlist notes:", error);
      res.status(500).json({ message: "Failed to update notes" });
    }
  });

  app.delete('/api/wishlist/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Verify ownership
      const userWishlist = await storage.getWishlistsByUserId(userId);
      const item = userWishlist.find(w => w.id === req.params.id);
      if (!item) {
        return res.status(404).json({ message: "Wishlist item not found or unauthorized" });
      }
      
      await storage.deleteWishlist(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      res.status(500).json({ message: "Failed to remove from wishlist" });
    }
  });

  // Activity Collection routes - for gifting/sharing multiple free activities
  app.get('/api/collections', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const collections = await storage.getActivityCollectionsByUserId(userId);
      res.json(collections);
    } catch (error) {
      console.error("Error fetching collections:", error);
      res.status(500).json({ message: "Failed to fetch collections" });
    }
  });

  app.get('/api/collections/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const collection = await storage.getActivityCollection(req.params.id);
      
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      if (collection.userId !== userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      res.json(collection);
    } catch (error) {
      console.error("Error fetching collection:", error);
      res.status(500).json({ message: "Failed to fetch collection" });
    }
  });

  app.get('/api/collections/share/:token', async (req, res) => {
    try {
      const collection = await storage.getActivityCollectionByShareToken(req.params.token);
      
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      // Fetch activities for the collection with payment metadata
      const activitiesData = await db.query.activities.findMany({
        where: inArray(activities.id, collection.activityIds),
        with: {
          category: true,
        },
      });
      
      // Format activities with payment information
      const formattedActivities = activitiesData.map(activity => ({
        ...activity,
        isPaid: activity.isPaid,
        price: activity.price,
        businessEntityId: activity.businessEntityId,
        revenueSharePercent: activity.revenueSharePercent,
        priceFormatted: activity.price ? `$${(activity.price / 100).toFixed(2)}` : null,
      }));
      
      res.json({
        ...collection,
        activities: formattedActivities,
      });
    } catch (error) {
      console.error("Error fetching shared collection:", error);
      res.status(500).json({ message: "Failed to fetch collection" });
    }
  });

  app.post('/api/collections', isAuthenticated, async (req: any, res) => {
    console.log('[POST /api/collections] Request received');
    console.log('[POST /api/collections] Body:', JSON.stringify(req.body));
    console.log('[POST /api/collections] User claims:', req.user?.claims);
    try {
      const userId = req.user.claims.sub;
      console.log('[POST /api/collections] User ID:', userId);
      
      if (!userId) {
        console.error('[POST /api/collections] User ID is missing!');
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const dataToValidate = {
        ...req.body,
        userId,
      };
      console.log('[POST /api/collections] Data to validate:', JSON.stringify(dataToValidate));
      
      const data = insertActivityCollectionSchema.parse(dataToValidate);
      console.log('[POST /api/collections] Parsed data:', JSON.stringify(data));
      
      const collection = await storage.createActivityCollection(data);
      console.log('[POST /api/collections] Collection created successfully:', collection.id);
      res.status(201).json(collection);
    } catch (error) {
      console.error("[POST /api/collections] Error creating collection:", error);
      if (error instanceof z.ZodError) {
        console.error('[POST /api/collections] Zod validation error:', JSON.stringify(error.errors));
        return res.status(400).json({ message: "Invalid collection data", errors: error.errors });
      }
      if (error instanceof Error) {
        console.error('[POST /api/collections] Error message:', error.message);
        console.error('[POST /api/collections] Error stack:', error.stack);
      }
      res.status(500).json({ message: "Failed to create collection" });
    }
  });

  app.post('/api/collections/:id/send-email', isAuthenticated, async (req: any, res) => {
    console.log('[POST /api/collections/:id/send-email] Request received');
    console.log('[POST /api/collections/:id/send-email] Collection ID:', req.params.id);
    console.log('[POST /api/collections/:id/send-email] Body:', req.body);
    try {
      const userId = req.user.claims.sub;
      const { recipientEmail } = req.body;
      
      console.log('[POST /api/collections/:id/send-email] User ID:', userId);
      console.log('[POST /api/collections/:id/send-email] Recipient Email:', recipientEmail);
      console.log('[POST /api/collections/:id/send-email] Resend available:', !!resend);
      
      if (!resend) {
        console.error('[POST /api/collections/:id/send-email] Resend not initialized!');
        return res.status(503).json({ message: "Email service not available" });
      }
      
      const collection = await storage.getActivityCollection(req.params.id);
      console.log('[POST /api/collections/:id/send-email] Collection fetched:', collection);
      
      if (!collection) {
        console.error('[POST /api/collections/:id/send-email] Collection not found');
        return res.status(404).json({ message: "Collection not found" });
      }
      
      if (collection.userId !== userId) {
        console.error('[POST /api/collections/:id/send-email] Unauthorized - userId mismatch');
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      const user = await storage.getUser(userId);
      console.log('[POST /api/collections/:id/send-email] User fetched:', user);
      
      if (!user) {
        console.error('[POST /api/collections/:id/send-email] User not found');
        return res.status(404).json({ message: "User not found" });
      }
      
      // Fetch activities for the collection
      console.log('[POST /api/collections/:id/send-email] Fetching activities for IDs:', collection.activityIds);
      const activitiesData = await db.query.activities.findMany({
        where: inArray(activities.id, collection.activityIds),
      });
      console.log('[POST /api/collections/:id/send-email] Activities fetched:', activitiesData.length);
      
      const collectionUrl = `https://lovebirds.agency/collection/${collection.shareToken}`;
      const activityCount = activitiesData.length;
      
      const emailPayload = {
        from: 'Lovebirds <connect@lovebirds.agency>',
        to: recipientEmail || user.email!,
        subject: `${user.firstName} sent you a date night collection! 💝`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
            <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #E91E63; font-size: 32px; margin: 0; font-family: 'Georgia', serif;">Lovebirds</h1>
                <p style="color: #666; font-size: 14px; margin-top: 5px;">A Date Night Gift For You</p>
              </div>

              <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <h2 style="color: #333; font-size: 24px; margin-top: 0;">${user.firstName} has a special gift for you! 💝</h2>
                
                <div style="background: #FFF3F8; border-left: 4px solid #E91E63; padding: 15px; border-radius: 4px; margin: 20px 0;">
                  <h3 style="margin-top: 0; color: #E91E63; font-size: 18px;">${collection.name}</h3>
                  ${collection.message ? `<p style="color: #666; margin: 10px 0 0 0; font-style: italic;">"${collection.message}"</p>` : ''}
                </div>

                <div style="margin: 25px 0; text-align: center;">
                  <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    ${user.firstName} has curated ${activityCount} special date night ${activityCount === 1 ? 'idea' : 'ideas'} just for you. 
                    Click below to reveal your personalized collection!
                  </p>
                  <div style="background: #f9f9f9; border-radius: 8px; padding: 20px; margin: 20px 0;">
                    <div style="font-size: 48px; margin-bottom: 10px;">🎁</div>
                    <div style="color: #999; font-size: 14px;">Your surprise awaits...</div>
                  </div>
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="${collectionUrl}" 
                     style="display: inline-block; background: #E91E63; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                    Reveal Your Gift
                  </a>
                </div>

                <div style="background: #f5f5f5; padding: 15px; border-radius: 4px; margin-top: 25px;">
                  <p style="margin: 0; color: #666; font-size: 14px;">
                    💡 Want to create your own date night collection? Visit <a href="https://lovebirds.agency" style="color: #E91E63;">Lovebirds</a> to get started!
                  </p>
                </div>
                
                <div style="background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%); border-left: 4px solid #E91E63; border-radius: 8px; padding: 20px; margin-top: 25px;">
                  <h3 style="color: #E91E63; font-size: 16px; margin-top: 0; margin-bottom: 10px;">Share Your Date Night Memories!</h3>
                  <p style="color: #666; line-height: 1.6; margin: 0; font-size: 14px;">
                    Enjoying these date ideas? We'd love to see your photos! Share on Instagram and tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> to inspire other couples. Your special moments could be featured on our page!
                  </p>
                </div>
              </div>

              <div style="text-align: center; margin-top: 30px; color: #999; font-size: 12px;">
                <p>Made with ❤️ by Lovebirds</p>
                <p>Creating unforgettable date experiences, one adventure at a time</p>
              </div>
            </div>
          </body>
          </html>
        `,
      };
      
      console.log('[POST /api/collections/:id/send-email] Sending email with payload:', {
        from: emailPayload.from,
        to: emailPayload.to,
        subject: emailPayload.subject,
      });
      
      const result = await resend.emails.send(emailPayload);
      console.log('[POST /api/collections/:id/send-email] Email sent successfully:', result);
      
      res.json({ message: "Collection email sent successfully" });
    } catch (error: any) {
      console.error("[POST /api/collections/:id/send-email] Error:", error);
      console.error("[POST /api/collections/:id/send-email] Error message:", error?.message);
      console.error("[POST /api/collections/:id/send-email] Error stack:", error?.stack);
      res.status(500).json({ message: "Failed to send collection email", error: error?.message });
    }
  });

  app.delete('/api/collections/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const collection = await storage.getActivityCollection(req.params.id);
      
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }
      
      if (collection.userId !== userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }
      
      await storage.deleteActivityCollection(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting collection:", error);
      res.status(500).json({ message: "Failed to delete collection" });
    }
  });

  // Public endpoint for fetching tip preset amounts
  app.get('/api/tip-settings', async (req, res) => {
    try {
      const settings = await storage.getTipSettings();
      if (!settings) {
        return res.status(404).json({ message: "Tip settings not found" });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching tip settings:", error);
      res.status(500).json({ message: "Failed to fetch tip settings" });
    }
  });

  // Collection tip checkout endpoint
  app.post('/api/collections/:id/tip', async (req, res) => {
    try {
      const { amountCents } = req.body;
      const collectionId = req.params.id;
      
      if (!amountCents || amountCents < 100) {
        return res.status(400).json({ message: "Tip amount must be at least $1.00" });
      }

      if (!stripe) {
        return res.status(503).json({ message: "Payment processing unavailable" });
      }

      // Verify collection exists
      const collection = await storage.getActivityCollection(collectionId);
      if (!collection) {
        return res.status(404).json({ message: "Collection not found" });
      }

      // Get user ID if authenticated, otherwise allow anonymous tipping
      const userId = (req as any).user?.claims?.sub || null;

      // Create tip record
      const tip = await storage.createCollectionTip({
        collectionId,
        tippingUserId: userId,
        amountCents,
        status: 'pending',
      });

      // Create Stripe checkout session
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Tip for Lovebirds',
              description: `Supporting the Lovebirds experience - Collection: ${collection.name}`,
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `${req.headers.origin || 'http://localhost:5000'}/collection/${collection.shareToken}?tip=success`,
        cancel_url: `${req.headers.origin || 'http://localhost:5000'}/collection/${collection.shareToken}?tip=canceled`,
        metadata: {
          type: 'collection_tip',
          tipId: tip.id,
          collectionId: collection.id,
        },
      });

      // Update tip with session ID
      await db.update(collectionTips)
        .set({ stripeCheckoutSessionId: session.id })
        .where(eq(collectionTips.id, tip.id));

      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Error creating tip checkout:", error);
      res.status(500).json({ message: "Failed to create tip checkout", error: error?.message });
    }
  });

  // Activity purchase checkout endpoint
  app.post('/api/activities/:id/checkout', async (req, res) => {
    try {
      const { email, shareToken } = req.body;
      
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }
      
      // Fetch activity
      const activity = await db.query.activities.findFirst({
        where: eq(activities.id, req.params.id),
      });
      
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      
      if (!activity.isPaid || !activity.price) {
        return res.status(400).json({ message: "This activity is not available for purchase" });
      }
      
      // Get business entity for revenue sharing
      let business = null;
      let revenueSharePercent = 0;
      if (activity.businessEntityId) {
        business = await storage.getBusinessEntity(activity.businessEntityId);
        revenueSharePercent = activity.revenueSharePercent ?? business?.defaultRevenueSharePercent ?? 90;
      }
      
      // Calculate revenue split
      const vendorPayoutCents = Math.round(activity.price * (revenueSharePercent / 100));
      const platformFeeCents = activity.price - vendorPayoutCents;
      
      // Create pending activity purchase record
      const purchaseData = {
        activityId: activity.id,
        purchaserEmail: email,
        status: 'pending' as const,
        amount: activity.price,
        businessEntityId: activity.businessEntityId,
        vendorPayoutCents,
        platformFeeCents,
        revenueSharePercent,
        shareToken,
      };
      
      const purchase = await db.insert(activityPurchases).values(purchaseData).returning();
      const purchaseId = purchase[0].id;
      
      // Create Stripe checkout session
      if (!stripe) {
        return res.status(503).json({ message: "Payment processing is not available" });
      }
      
      // Build checkout session params
      const sessionParams: any = {
        mode: 'payment',
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'usd',
              unit_amount: activity.price,
              product_data: {
                name: activity.title,
                description: `${activity.location} - ${activity.description.substring(0, 200)}`,
                images: activity.imageUrl ? [activity.imageUrl] : undefined,
              },
            },
            quantity: 1,
          },
        ],
        customer_email: email,
        success_url: `${process.env.FRONTEND_URL || 'https://lovebirds.agency'}/collection/${shareToken}?purchase=success`,
        cancel_url: `${process.env.FRONTEND_URL || 'https://lovebirds.agency'}/collection/${shareToken}?purchase=cancelled`,
        metadata: {
          purchaseId,
          activityId: activity.id,
          businessEntityId: activity.businessEntityId || '',
          shareToken: shareToken || '',
          type: 'activity_purchase',
          revenueSharePercent: revenueSharePercent.toString(),
        },
      };
      
      // If business has Stripe Connect enabled and active, use automatic split payment
      if (business?.useAutomaticSplit && business.stripeAccountId && business.stripeAccountStatus === 'active') {
        sessionParams.payment_intent_data = {
          application_fee_amount: platformFeeCents,
          transfer_data: {
            destination: business.stripeAccountId,
          },
        };
        console.log(`[Activity Checkout] Automatic split enabled for business ${business.id}: Partner gets $${(vendorPayoutCents / 100).toFixed(2)}, Platform fee $${(platformFeeCents / 100).toFixed(2)}`);
      } else {
        console.log(`[Activity Checkout] Manual payout mode for activity ${activity.id}: Will require admin payout of $${(vendorPayoutCents / 100).toFixed(2)} to partner`);
      }
      
      const session = await stripe.checkout.sessions.create(sessionParams);
      
      // Update purchase with session ID
      await db.update(activityPurchases)
        .set({ stripeSessionId: session.id })
        .where(eq(activityPurchases.id, purchaseId));
      
      res.json({ checkoutUrl: session.url });
    } catch (error: any) {
      console.error("Error creating activity checkout:", error);
      res.status(500).json({ message: "Failed to create checkout session", error: error?.message });
    }
  });

  // OLD Review routes (now handled by activitiesRouter) - REMOVE THESE
  /*
  app.get('/api/activities/:activityId/reviews', async (req, res) => {
    try {
      const reviews = await storage.getReviewsByActivityId(req.params.activityId);
      res.json(reviews);
    } catch (error) {
      console.error("Error fetching reviews:", error);
      res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.get('/api/activities/:activityId/rating', async (req, res) => {
    try {
      const ratingData = await storage.getActivityAverageRating(req.params.activityId);
      res.json(ratingData);
    } catch (error) {
      console.error("Error fetching rating:", error);
      res.status(500).json({ message: "Failed to fetch rating" });
    }
  });

  app.post('/api/reviews', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = insertReviewSchema.parse({
        ...req.body,
        userId,
      });
      
      const review = await storage.createReview(data);
      res.status(201).json(review);
    } catch (error) {
      console.error("Error creating review:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid review data" });
      }
      res.status(500).json({ message: "Failed to create review" });
    }
  });

  app.patch('/api/reviews/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existingReview = await storage.getReview(req.params.id);
      
      if (!existingReview) {
        return res.status(404).json({ message: "Review not found" });
      }
      
      if (existingReview.userId !== userId) {
        return res.status(403).json({ message: "Not authorized to edit this review" });
      }

      const data = insertReviewSchema.partial().parse(req.body);
      const review = await storage.updateReview(req.params.id, data);
      
      res.json(review);
    } catch (error) {
      console.error("Error updating review:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid review data" });
      }
      res.status(500).json({ message: "Failed to update review" });
    }
  });

  app.delete('/api/reviews/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existingReview = await storage.getReview(req.params.id);
      
      if (!existingReview) {
        return res.status(404).json({ message: "Review not found" });
      }
      
      if (existingReview.userId !== userId) {
        return res.status(403).json({ message: "Not authorized to delete this review" });
      }

      await storage.deleteReview(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting review:", error);
      res.status(500).json({ message: "Failed to delete review" });
    }
  });
  */
  // End OLD Review routes

  // Admin routes (protected)
  app.post('/api/admin/categories', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertCategorySchema.parse(req.body);
      const category = await storage.createCategory(data);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid category data" });
      }
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  app.patch('/api/admin/categories/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertCategorySchema.parse(req.body);
      const category = await storage.updateCategory(req.params.id, data);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error updating category:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid category data" });
      }
      res.status(500).json({ message: "Failed to update category" });
    }
  });

  app.delete('/api/admin/categories/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteCategory(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting category:", error);
      res.status(500).json({ message: "Failed to delete category" });
    }
  });

  app.get('/api/admin/tip-settings', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const settings = await storage.getTipSettings();
      if (!settings) {
        return res.status(404).json({ message: "Tip settings not found" });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching tip settings:", error);
      res.status(500).json({ message: "Failed to fetch tip settings" });
    }
  });

  app.post('/api/admin/tip-settings/initialize', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('[TIP SETTINGS] Checking if tip settings already exist...');
      const existing = await storage.getTipSettings();
      if (existing) {
        console.log('[TIP SETTINGS] Settings already exist, returning existing');
        return res.json(existing);
      }
      
      console.log('[TIP SETTINGS] Creating default tip settings...');
      const defaultSettings = {
        presetAmountsCents: [500, 1000, 2000], // $5, $10, $20
      };
      
      const created = await storage.createTipSettings(defaultSettings);
      console.log('[TIP SETTINGS] ✅ Tip settings initialized successfully');
      res.status(201).json(created);
    } catch (error) {
      console.error('[TIP SETTINGS] ❌ Error initializing tip settings:', error);
      res.status(500).json({ message: "Failed to initialize tip settings" });
    }
  });

  app.patch('/api/admin/tip-settings/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = z.object({
        presetAmountsCents: z.array(z.number().int().positive()).min(1).max(5)
      }).parse(req.body);
      
      const updated = await storage.updateTipSettings(req.params.id, data);
      if (!updated) {
        return res.status(404).json({ message: "Tip settings not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating tip settings:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid tip settings data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update tip settings" });
    }
  });

  app.post('/api/admin/activities', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('[CREATE ACTIVITY] Raw request body:', JSON.stringify(req.body, null, 2));
      console.log('[CREATE ACTIVITY] imageUrls from body:', req.body.imageUrls);
      console.log('[CREATE ACTIVITY] imageUrls type:', typeof req.body.imageUrls, 'isArray:', Array.isArray(req.body.imageUrls));
      
      const data = insertActivitySchema.parse(req.body);
      console.log('[CREATE ACTIVITY] After parsing:', JSON.stringify(data, null, 2));
      console.log('[CREATE ACTIVITY] Parsed imageUrls:', data.imageUrls);
      
      const activity = await storage.createActivity(data);
      console.log('[CREATE ACTIVITY] Created activity:', JSON.stringify(activity, null, 2));
      res.status(201).json(activity);
    } catch (error) {
      console.error("Error creating activity:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid activity data" });
      }
      res.status(500).json({ message: "Failed to create activity" });
    }
  });

  app.patch('/api/admin/activities/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('[UPDATE ACTIVITY] Activity ID:', req.params.id);
      console.log('[UPDATE ACTIVITY] Raw request body:', JSON.stringify(req.body, null, 2));
      console.log('[UPDATE ACTIVITY] imageUrls from body:', req.body.imageUrls);
      console.log('[UPDATE ACTIVITY] imageUrls type:', typeof req.body.imageUrls, 'isArray:', Array.isArray(req.body.imageUrls));
      
      const data = insertActivitySchema.parse(req.body);
      console.log('[UPDATE ACTIVITY] After parsing:', JSON.stringify(data, null, 2));
      console.log('[UPDATE ACTIVITY] Parsed imageUrls:', data.imageUrls);
      
      const activity = await storage.updateActivity(req.params.id, data);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      console.log('[UPDATE ACTIVITY] Updated activity:', JSON.stringify(activity, null, 2));
      res.json(activity);
    } catch (error) {
      console.error("Error updating activity:", error);
      if (error instanceof z.ZodError) {
        console.error("Zod validation errors:", error.errors);
        return res.status(400).json({ message: "Invalid activity data", errors: error.errors });
      }
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid activity data" });
      }
      res.status(500).json({ message: "Failed to update activity" });
    }
  });

  // Toggle featured status for activity
  app.post('/api/admin/activities/:id/toggle-featured', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const activity = await storage.toggleActivityFeatured(req.params.id);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      res.json(activity);
    } catch (error) {
      console.error("Error toggling featured status:", error);
      res.status(500).json({ message: "Failed to toggle featured status" });
    }
  });

  // Approve activity
  app.post('/api/activities/admin/:id/approve', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const activity = await storage.updateActivityStatus(req.params.id, 'approved', userId);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      res.json(activity);
    } catch (error) {
      console.error("Error approving activity:", error);
      if (error instanceof Error) {
        if (error.message.includes('Invalid status')) {
          return res.status(400).json({ message: error.message });
        }
        if (error.message.includes('Admin approval required')) {
          return res.status(403).json({ message: error.message });
        }
      }
      res.status(500).json({ message: "Failed to approve activity" });
    }
  });

  // Reject activity
  app.post('/api/activities/admin/:id/reject', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const activity = await storage.updateActivityStatus(req.params.id, 'rejected', userId);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      res.json(activity);
    } catch (error) {
      console.error("Error rejecting activity:", error);
      if (error instanceof Error && error.message.includes('Invalid status')) {
        return res.status(400).json({ message: error.message });
      }
      res.status(500).json({ message: "Failed to reject activity" });
    }
  });

  // Simple in-memory rate limiting for public reports (IP-based)
  const publicReportRateLimits = new Map<string, number[]>();
  const PUBLIC_REPORT_RATE_LIMIT = 10; // Max 10 reports per IP per hour
  const PUBLIC_REPORT_RATE_WINDOW = 60 * 60 * 1000; // 1 hour
  
  // Public activity report endpoint (no auth required, rate-limited by IP)
  app.post('/api/public/activity-reports', async (req: any, res) => {
    try {
      const { activityId, reportType, description } = req.body;
      
      // Get user IP for rate limiting
      const userIp = req.ip || req.connection.remoteAddress || 'unknown';
      
      // Check rate limit
      const now = Date.now();
      const ipRequests = publicReportRateLimits.get(userIp) || [];
      const recentRequests = ipRequests.filter(timestamp => now - timestamp < PUBLIC_REPORT_RATE_WINDOW);
      
      if (recentRequests.length >= PUBLIC_REPORT_RATE_LIMIT) {
        console.warn(`[Public Activity Report] Rate limit exceeded for IP: ${userIp}`);
        return res.status(429).json({ message: "Too many reports. Please try again later." });
      }
      
      // Update rate limit tracking
      recentRequests.push(now);
      publicReportRateLimits.set(userIp, recentRequests);
      
      // Sanitize description to prevent abuse
      const sanitizedDescription = description ? description.substring(0, 1000).trim() : '';
      
      // Use IP address as anonymous user ID
      const anonymousUserId = `anonymous_${userIp}`;
      
      console.log("[Public Activity Report] Request received:", { activityId, reportType, description: sanitizedDescription, ip: userIp });
      
      // Validate request data
      const validation = insertActivityReportSchema.safeParse({
        activityId,
        reportType,
        description: sanitizedDescription,
        userId: anonymousUserId,
      });
      
      if (!validation.success) {
        console.error("[Public Activity Report] Validation failed:", validation.error.errors);
        return res.status(400).json({ 
          message: "Invalid report data",
          errors: validation.error.errors.map(e => ({ path: e.path.join('.'), message: e.message }))
        });
      }
      
      // Get activity details for email
      const activity = await storage.getActivity(activityId);
      if (!activity) {
        return res.status(404).json({ message: "Activity not found" });
      }
      
      // Save report to database
      const report = await storage.createActivityReport(validation.data);
      console.log("[Activity Report] Report created successfully:", report.id);
      
      // Send email notification
      if (resend) {
        try {
          const reportTypeLabels: Record<string, string> = {
            expired: 'Expired/Closed',
            abuse: 'Inappropriate Content',
            incorrect_info: 'Incorrect Information',
            other: 'Other Issue'
          };
          
          await resend.emails.send({
            from: 'Lovebirds Reports <noreply@lovebirds.agency>',
            to: 'connect@lovebirds.agency',
            subject: `Activity Report: ${activity.title}`,
            html: `
              <h2>New Activity Report Submitted</h2>
              <p><strong>Activity:</strong> ${activity.title}</p>
              <p><strong>Location:</strong> ${activity.location || 'N/A'}</p>
              <p><strong>Report Type:</strong> ${reportTypeLabels[reportType] || reportType}</p>
              <p><strong>Description:</strong></p>
              <p>${sanitizedDescription || 'No additional details provided'}</p>
              <p><strong>Reporter:</strong> ${anonymousUserId.startsWith('anonymous_') ? 'Anonymous' : anonymousUserId}</p>
              <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
              <hr>
              <p><small>Report ID: ${report.id}</small></p>
            `
          });
          console.log("[Activity Report] Email notification sent successfully");
        } catch (emailError) {
          console.error("[Activity Report] Failed to send email notification:", emailError);
          // Don't fail the request if email fails
        }
      }
      
      res.status(201).json(report);
    } catch (error) {
      console.error("[Activity Report] Error creating activity report:", error);
      if (error instanceof Error) {
        return res.status(500).json({ message: `Failed to create report: ${error.message}` });
      }
      res.status(500).json({ message: "Failed to create report" });
    }
  });

  app.delete('/api/admin/activities/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteActivity(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting activity:", error);
      res.status(500).json({ message: "Failed to delete activity" });
    }
  });

  // OLD Package routes (now handled by packagesRouter) - REMOVE THESE
  /*
  app.get('/api/packages', async (req, res) => {
    try {
      const packages = await storage.getActivePackages();
      
      // Update featured status based on expiry and sort featured first
      const packagesWithFeatured = packages.map(pkg => {
        const isFeaturedNow = pkg.featured && 
          (!pkg.featuredUntil || new Date(pkg.featuredUntil) > new Date());
        return {
          ...pkg,
          featured: isFeaturedNow,
        };
      });
      
      packagesWithFeatured.sort((a, b) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return 0;
      });
      
      res.json(packagesWithFeatured);
    } catch (error) {
      console.error("Error fetching packages:", error);
      res.status(500).json({ message: "Failed to fetch packages" });
    }
  });

  app.get('/api/packages/:id', async (req, res) => {
    try {
      const pkg = await storage.getPackage(req.params.id);
      if (!pkg) {
        return res.status(404).json({ message: "Package not found" });
      }
      res.json(pkg);
    } catch (error) {
      console.error("Error fetching package:", error);
      res.status(500).json({ message: "Failed to fetch package" });
    }
  });
  */
  // End OLD Package routes

  // Admin package management routes
  app.get('/api/admin/packages', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const packages = await storage.getPackages();
      res.json(packages);
    } catch (error) {
      console.error("Error fetching all packages:", error);
      res.status(500).json({ message: "Failed to fetch packages" });
    }
  });

  app.post('/api/admin/packages', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertPackageSchema.parse(req.body);
      const pkg = await storage.createPackage(data);
      res.status(201).json(pkg);
    } catch (error) {
      console.error("Error creating package:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid package data" });
      }
      res.status(500).json({ message: "Failed to create package" });
    }
  });

  app.patch('/api/admin/packages/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertPackageSchema.parse(req.body);
      const pkg = await storage.updatePackage(req.params.id, data);
      if (!pkg) {
        return res.status(404).json({ message: "Package not found" });
      }
      res.json(pkg);
    } catch (error) {
      console.error("Error updating package:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid package data" });
      }
      res.status(500).json({ message: "Failed to update package" });
    }
  });

  app.delete('/api/admin/packages/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deletePackage(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting package:", error);
      res.status(500).json({ message: "Failed to delete package" });
    }
  });

  // Admin routes for gift shop management
  app.get('/api/admin/gifts', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const gifts = await storage.getAllGifts();
      res.json(gifts);
    } catch (error) {
      console.error("Error fetching gifts:", error);
      res.status(500).json({ message: "Failed to fetch gifts" });
    }
  });

  // Gift image upload endpoint
  app.post('/api/upload/gift-image', isAuthenticated, isAdmin, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating gift image upload URL:", error);
      res.status(500).json({ message: "Failed to generate upload URL" });
    }
  });

  app.post('/api/admin/gifts', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertGiftSchema.parse(req.body);
      const gift = await storage.createGift(data);
      res.status(201).json(gift);
    } catch (error) {
      console.error("Error creating gift:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid gift data" });
      }
      res.status(500).json({ message: "Failed to create gift" });
    }
  });

  app.patch('/api/admin/gifts/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertGiftSchema.parse(req.body);
      const gift = await storage.updateGift(req.params.id, data);
      if (!gift) {
        return res.status(404).json({ message: "Gift not found" });
      }
      res.json(gift);
    } catch (error) {
      console.error("Error updating gift:", error);
      if (error instanceof Error && error.message.includes('validation')) {
        return res.status(400).json({ message: "Invalid gift data" });
      }
      res.status(500).json({ message: "Failed to update gift" });
    }
  });

  app.delete('/api/admin/gifts/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteGift(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting gift:", error);
      res.status(500).json({ message: "Failed to delete gift" });
    }
  });

  // User route to view gifts
  app.get('/api/gifts', async (req, res) => {
    try {
      const gifts = await storage.getActiveGifts();
      res.json(gifts);
    } catch (error) {
      console.error("Error fetching gifts:", error);
      res.status(500).json({ message: "Failed to fetch gifts" });
    }
  });

  // Payment routes (from javascript_stripe blueprint)
  app.post('/api/create-payment-intent', isAuthenticated, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ 
        message: "Payment service unavailable. Please configure Stripe API keys." 
      });
    }

    try {
      const { packageId } = req.body;
      
      if (!packageId) {
        return res.status(400).json({ message: "Package ID is required" });
      }

      const pkg = await storage.getPackage(packageId);
      if (!pkg) {
        return res.status(404).json({ message: "Package not found" });
      }

      if (!pkg.isActive) {
        return res.status(400).json({ message: "Package is not available for purchase" });
      }

      // Get business entity if package has one
      let business = null;
      let revenueSharePercent = 90; // Default platform takes 10%
      
      if (pkg.businessEntityId) {
        business = await storage.getBusinessEntity(pkg.businessEntityId);
        // Use package-specific share, or business default, or platform default
        revenueSharePercent = pkg.revenueSharePercent || business?.defaultRevenueSharePercent || 90;
      }

      const paymentIntentParams: any = {
        amount: pkg.price,
        currency: "usd",
        metadata: {
          packageId: pkg.id,
          userId: req.user.claims.sub,
          businessEntityId: pkg.businessEntityId || '',
          revenueSharePercent: revenueSharePercent.toString(),
        },
      };

      // If business has Stripe Connect enabled and active, use split payment
      if (business?.useAutomaticSplit && business.stripeAccountId && business.stripeAccountStatus === 'active') {
        const businessShare = Math.round((pkg.price * revenueSharePercent) / 100);
        const platformFee = pkg.price - businessShare;
        
        paymentIntentParams.application_fee_amount = platformFee;
        paymentIntentParams.transfer_data = {
          destination: business.stripeAccountId,
        };
      }

      const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

      // Create pending purchase record
      const purchaseData: any = {
        userId: req.user.claims.sub,
        packageId: pkg.id,
        stripePaymentIntentId: paymentIntent.id,
        amount: pkg.price,
        status: 'pending',
      };

      if (pkg.businessEntityId) {
        purchaseData.businessEntityId = pkg.businessEntityId;
        purchaseData.revenueShareAmount = Math.round((pkg.price * revenueSharePercent) / 100);
      }

      await storage.createPurchase(purchaseData);
      // Note: Payout records are created in webhook handler to avoid duplicates

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  // Purchase routes
  app.get('/api/purchases', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const purchases = await storage.getPurchasesByUserId(userId);
      res.json(purchases);
    } catch (error) {
      console.error("Error fetching purchases:", error);
      res.status(500).json({ message: "Failed to fetch purchases" });
    }
  });

  // Checklist routes
  app.get('/api/checklist/:token', async (req, res) => {
    try {
      const { token } = req.params;
      
      const purchase = await db.query.purchases.findFirst({
        where: eq(purchases.checklistToken, token),
        with: {
          package: true,
          user: {
            columns: {
              id: true,
              firstName: true,
              lastName: true,
            }
          },
          activityCompletions: true,
        },
      });

      if (!purchase || !purchase.package) {
        return res.status(404).json({ message: "Checklist not found" });
      }

      const activityIds = purchase.package.activityIds || [];
      const activitiesData = await db.query.activities.findMany({
        where: inArray(activities.id, activityIds),
        with: {
          category: true,
        },
      });

      const completedActivityIds = new Set(
        (purchase.activityCompletions || []).map((c: any) => c.activityId)
      );

      const activitiesWithCompletion = activitiesData.map(activity => ({
        ...activity,
        isCompleted: completedActivityIds.has(activity.id),
      }));

      res.json({
        purchase: {
          id: purchase.id,
          createdAt: purchase.createdAt,
        },
        package: {
          name: purchase.package.name,
          description: purchase.package.description,
          imageUrl: purchase.package.imageUrl,
        },
        user: purchase.user,
        activities: activitiesWithCompletion,
        completedCount: completedActivityIds.size,
        totalCount: activityIds.length,
      });
    } catch (error) {
      console.error("Error fetching checklist:", error);
      res.status(500).json({ message: "Failed to fetch checklist" });
    }
  });

  app.post('/api/checklist/toggle', async (req, res) => {
    try {
      const { purchaseId, activityId, checklistToken } = req.body;

      if (!purchaseId || !activityId || !checklistToken) {
        return res.status(400).json({ message: "Purchase ID, Activity ID, and Checklist Token are required" });
      }

      const purchase = await db.query.purchases.findFirst({
        where: and(
          eq(purchases.id, purchaseId),
          eq(purchases.checklistToken, checklistToken)
        ),
      });

      if (!purchase) {
        return res.status(404).json({ message: "Purchase not found or invalid token" });
      }

      const existingCompletion = await db.query.activityCompletions.findFirst({
        where: and(
          eq(activityCompletions.purchaseId, purchaseId),
          eq(activityCompletions.activityId, activityId),
          eq(activityCompletions.userId, purchase.userId)
        ),
      });

      if (existingCompletion) {
        await db.delete(activityCompletions).where(eq(activityCompletions.id, existingCompletion.id));
        res.json({ completed: false });
      } else {
        await db.insert(activityCompletions).values({
          purchaseId,
          activityId,
          userId: purchase.userId,
        });
        res.json({ completed: true });
      }
    } catch (error) {
      console.error("Error toggling activity completion:", error);
      res.status(500).json({ message: "Failed to toggle completion" });
    }
  });

  app.post('/api/checklist/send', isAuthenticated, async (req: any, res) => {
    try {
      const { purchaseId } = req.body;
      const userId = req.user.claims.sub;

      if (!purchaseId) {
        console.error("[Checklist Send] Purchase ID missing");
        return res.status(400).json({ message: "Purchase ID is required" });
      }

      if (!resend) {
        console.error("[Checklist Send] Resend not configured");
        return res.status(503).json({ message: "Email service not available" });
      }

      const purchase = await db.query.purchases.findFirst({
        where: eq(purchases.id, purchaseId),
        with: {
          package: true,
          user: true,
        },
      });

      if (!purchase) {
        console.error("[Checklist Send] Purchase not found:", purchaseId);
        return res.status(404).json({ message: "Purchase not found" });
      }

      if (purchase.userId !== userId) {
        console.error("[Checklist Send] Unauthorized access attempt:", { purchaseUserId: purchase.userId, requestUserId: userId });
        return res.status(403).json({ message: "Unauthorized" });
      }

      if (!purchase.user?.email) {
        console.error("[Checklist Send] User email missing:", purchase.userId);
        return res.status(400).json({ message: "User email not found. Please update your profile." });
      }

      const activityIds = purchase.package?.activityIds || [];
      const activitiesData = await db.query.activities.findMany({
        where: inArray(activities.id, activityIds),
      });

      const checklistUrl = `https://lovebirds.agency/checklist/${purchase.checklistToken}`;

      const activityListHTML = activitiesData.map(activity => `
        <div style="padding: 12px; background: #f9f9f9; border-radius: 8px; margin-bottom: 8px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 20px; height: 20px; border: 2px solid #E91E63; border-radius: 4px; flex-shrink: 0;"></div>
            <div>
              <div style="font-weight: 600; color: #333;">${activity.title}</div>
              <div style="font-size: 14px; color: #666;">${activity.location}</div>
            </div>
          </div>
        </div>
      `).join('');

      console.log("[Checklist Send] Sending email to:", purchase.user.email, "for package:", purchase.package?.name);
      
      await resend.emails.send({
        from: 'Lovebirds <connect@lovebirds.agency>',
        to: purchase.user.email,
        subject: `Your ${purchase.package?.name} Date Night Checklist 💝`,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
            <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="color: #E91E63; font-size: 32px; margin: 0; font-family: 'Georgia', serif;">Lovebirds</h1>
                <p style="color: #666; font-size: 14px; margin-top: 5px;">Your Date Night Adventure Awaits</p>
              </div>

              <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <h2 style="color: #333; font-size: 24px; margin-top: 0;">Hey ${purchase.user.firstName}! 👋</h2>
                <p style="color: #666; line-height: 1.6;">
                  Ready to make some memories? Here's your interactive checklist for <strong>${purchase.package?.name}</strong>!
                </p>

                <div style="margin: 25px 0;">
                  ${activityListHTML}
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="${checklistUrl}" 
                     style="display: inline-block; background: #E91E63; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
                    Open My Interactive Checklist
                  </a>
                </div>

                <div style="background: #FFF3F8; border-left: 4px solid #E91E63; padding: 15px; border-radius: 4px; margin-top: 25px;">
                  <p style="margin: 0; color: #333; font-size: 14px;">
                    <strong>💡 Pro Tip:</strong> Bookmark your checklist page to track your progress and check off activities as you complete them together!
                  </p>
                </div>
                
                <div style="background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%); border-left: 4px solid #E91E63; border-radius: 8px; padding: 20px; margin-top: 25px;">
                  <h3 style="color: #E91E63; font-size: 16px; margin-top: 0; margin-bottom: 10px;">Share Your Date Night Memories!</h3>
                  <p style="color: #666; line-height: 1.6; margin: 0; font-size: 14px;">
                    We'd love to see you enjoying your date night adventures! Share your photos on Instagram and tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> to inspire other couples. Your special moments could be featured on our page!
                  </p>
                </div>
              </div>

              <div style="text-align: center; margin-top: 30px; color: #999; font-size: 12px;">
                <p>Made with ❤️ by Lovebirds</p>
                <p>Creating unforgettable date experiences, one adventure at a time</p>
              </div>
            </div>
          </body>
          </html>
        `,
      });

      console.log("[Checklist Send] Email sent successfully to:", purchase.user.email);
      res.json({ message: "Checklist email sent successfully" });
    } catch (error: any) {
      console.error("Error sending checklist email:", error);
      console.error("Error details:", error.message, error.stack);
      res.status(500).json({ message: "Failed to send checklist email" });
    }
  });

  // Redemption routes for business partners
  app.get('/api/redeem/validate/:code', isAuthenticated, isBusiness, async (req, res) => {
    try {
      const { code } = req.params;
      const purchase = await storage.getPurchaseByRedemptionCode(code);
      
      if (!purchase) {
        return res.status(404).json({ message: "Invalid redemption code" });
      }
      
      if (purchase.isRedeemed) {
        return res.status(400).json({ 
          message: "Code already redeemed",
          redeemedAt: purchase.redeemedAt
        });
      }
      
      res.json({
        valid: true,
        package: purchase.package,
        purchaseDate: purchase.createdAt,
        amount: purchase.amount
      });
    } catch (error) {
      console.error("Error validating redemption code:", error);
      res.status(500).json({ message: "Failed to validate code" });
    }
  });

  app.post('/api/redeem', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const { redemptionCode } = req.body;
      
      if (!redemptionCode) {
        return res.status(400).json({ message: "Redemption code is required" });
      }
      
      const purchase = await storage.getPurchaseByRedemptionCode(redemptionCode);
      
      if (!purchase) {
        return res.status(404).json({ message: "Invalid redemption code" });
      }
      
      if (purchase.isRedeemed) {
        return res.status(400).json({ 
          message: "This code has already been redeemed",
          redeemedAt: purchase.redeemedAt
        });
      }
      
      const businessEntity = await storage.getBusinessEntityByUserId(req.user.claims.sub);
      
      if (!businessEntity) {
        return res.status(403).json({ message: "Business entity not found" });
      }
      
      const redeemed = await storage.redeemPurchase(redemptionCode, businessEntity.id);
      
      res.json({
        success: true,
        message: "Package redeemed successfully",
        purchase: redeemed,
        package: purchase.package
      });
    } catch (error) {
      console.error("Error redeeming purchase:", error);
      res.status(500).json({ message: "Failed to redeem purchase" });
    }
  });

  // Utility function to generate unique redemption codes
  function generateRedemptionCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed ambiguous characters
    let code = 'LB-';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  // Stripe webhook handler for payment confirmation
  app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
    if (!stripe) {
      return res.status(503).json({ message: "Stripe not configured" });
    }

    const sig = req.headers['stripe-signature'] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
      if (webhookSecret) {
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } else {
        event = JSON.parse(req.body.toString());
      }
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as any;
      
      try {
        if (session.metadata?.type === 'activity_purchase') {
          const purchaseId = session.metadata.purchaseId;
          const activityId = session.metadata.activityId;
          
          if (!purchaseId || !activityId) {
            console.error('Missing required metadata in activity purchase session');
            return res.status(400).json({ error: 'Missing metadata' });
          }
          
          // Generate redemption code
          const redemptionCode = `LB-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
          
          // Update purchase status
          await db.update(activityPurchases)
            .set({
              status: 'paid',
              stripePaymentIntentId: session.payment_intent,
              redemptionCode,
              updatedAt: new Date(),
            })
            .where(eq(activityPurchases.id, purchaseId));
          
          // Get purchase details for email
          const purchase = await db.query.activityPurchases.findFirst({
            where: eq(activityPurchases.id, purchaseId),
          });
          
          const activity = await db.query.activities.findFirst({
            where: eq(activities.id, activityId),
          });
          
          // Send confirmation email
          if (resend && purchase && activity) {
            try {
              await resend.emails.send({
                from: 'Lovebirds <connect@lovebirds.agency>',
                to: purchase.purchaserEmail,
                subject: 'Your Lovebirds Activity Purchase Confirmation',
                html: `
                  <!DOCTYPE html>
                  <html>
                  <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  </head>
                  <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
                    <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
                      <div style="text-align: center; margin-bottom: 30px;">
                        <h1 style="color: #E91E63; font-size: 32px; margin: 0; font-family: 'Georgia', serif;">Lovebirds</h1>
                        <p style="color: #666; font-size: 14px; margin-top: 5px;">Your Activity Purchase Confirmation</p>
                      </div>
                      <div style="background: white; border-radius: 12px; padding: 30px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                        <h2 style="color: #333; font-size: 24px; margin-top: 0;">Purchase Complete! 🎉</h2>
                        <p style="color: #666; line-height: 1.6;">Thank you for your purchase! Your date night activity is ready.</p>
                        <div style="background: #f9f9f9; border-radius: 8px; padding: 20px; margin: 20px 0;">
                          <h3 style="color: #333; font-size: 18px; margin-top: 0;">${activity.title}</h3>
                          <p style="color: #666; margin: 5px 0;"><strong>Location:</strong> ${activity.location}</p>
                          <p style="color: #666; margin: 5px 0;"><strong>Amount Paid:</strong> $${(purchase.amount / 100).toFixed(2)}</p>
                        </div>
                        <div style="background: #E91E63; color: white; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
                          <p style="margin: 0; font-size: 14px;">Your Redemption Code</p>
                          <p style="font-size: 24px; font-weight: bold; margin: 10px 0; letter-spacing: 2px;">${redemptionCode}</p>
                          <p style="margin: 0; font-size: 12px; opacity: 0.9;">Present this code when you arrive</p>
                        </div>
                        <p style="color: #666; line-height: 1.6; margin-top: 20px;">Have a wonderful date night!</p>
                        
                        <div style="background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%); border-left: 4px solid #E91E63; border-radius: 8px; padding: 20px; margin: 25px 0;">
                          <h3 style="color: #E91E63; font-size: 16px; margin-top: 0; margin-bottom: 10px;">Share Your Date Night Memories!</h3>
                          <p style="color: #666; line-height: 1.6; margin: 0; font-size: 14px;">
                            We'd love to see you enjoying your date experience! Share your photos on Instagram and tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> to inspire other couples. Your special moments could be featured on our page!
                          </p>
                        </div>
                      </div>
                      <div style="text-align: center; margin-top: 30px; color: #999; font-size: 12px;">
                        <p>© ${new Date().getFullYear()} Lovebirds. All rights reserved.</p>
                      </div>
                    </div>
                  </body>
                  </html>
                `,
              });
              console.log(`Sent activity purchase confirmation to ${purchase.purchaserEmail}`);
            } catch (emailError) {
              console.error('Failed to send activity purchase confirmation email:', emailError);
            }
          }
          
          console.log(`Activity purchase ${purchaseId} marked as paid with redemption code ${redemptionCode}`);
        } else if (session.metadata?.type === 'partnership_tier') {
          const userId = session.metadata.userId;
          const tierId = session.metadata.tierId;
          const businessName = session.metadata.businessName;
          const businessType = session.metadata.businessType;
          const location = session.metadata.location;
          const website = session.metadata.website;
          const contactEmail = session.metadata.contactEmail;
          const contactPhone = session.metadata.contactPhone;
          
          if (!userId || !tierId) {
            console.error('Missing required metadata in checkout session');
            return res.status(400).json({ error: 'Missing metadata' });
          }
          
          const tier = await storage.getPartnershipTier(tierId);
          if (!tier) {
            console.error('Partnership tier not found:', tierId);
            return res.status(404).json({ error: 'Tier not found' });
          }
          
          const existingBusinessEntity = await storage.getBusinessEntityByUserId(userId);
          if (existingBusinessEntity) {
            await storage.updateBusinessEntity(existingBusinessEntity.id, {
              partnershipTierId: tierId,
              businessName: businessName || existingBusinessEntity.businessName,
              businessType: businessType || existingBusinessEntity.businessType,
              location: location || existingBusinessEntity.location,
              website: website || existingBusinessEntity.website,
              contactEmail: contactEmail || existingBusinessEntity.contactEmail,
              contactPhone: contactPhone || existingBusinessEntity.contactPhone,
            });
          } else {
            await storage.createBusinessEntity({
              userId,
              partnershipTierId: tierId,
              businessName: businessName || 'New Partner',
              businessType: businessType || 'Other',
              location: location || 'Not specified',
              website,
              contactEmail,
              contactPhone,
            });
          }
          
          await storage.updateUser(userId, { isBusiness: true });
          
          const user = await storage.getUser(userId);
          if (user && user.email && resend) {
            try {
              await resend.emails.send({
                from: 'connect@lovebirds.agency',
                to: user.email,
                subject: `Welcome to Lovebirds ${tier.name}!`,
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h1 style="color: #E91E63;">Welcome to the Lovebirds Partner Program!</h1>
                    <p>Hi ${user.firstName},</p>
                    <p>Thank you for joining our ${tier.name} program! We're excited to have you as a partner.</p>
                    
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                      <h2 style="margin-top: 0;">${tier.name}</h2>
                      <p>${tier.description}</p>
                    </div>
                    
                    <div style="background: #fff3e0; padding: 20px; border-radius: 8px; margin: 20px 0;">
                      <h3 style="margin-top: 0;">Next Steps</h3>
                      <ol>
                        <li>Access your partner dashboard at lovebirds.agency/partner-dashboard</li>
                        <li>Complete your business profile</li>
                        <li>Start creating amazing date experiences!</li>
                      </ol>
                    </div>
                    
                    <div style="background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%); border-left: 4px solid #E91E63; padding: 20px; border-radius: 8px; margin: 20px 0;">
                      <h3 style="color: #E91E63; margin-top: 0;">Help Us Spread the Love!</h3>
                      <p style="color: #666; margin: 0;">
                        Encourage your customers to share their date night experiences on Instagram! Ask them to tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> - it helps build awareness for your business and the Lovebirds platform. Featured photos could bring more couples to your door!
                      </p>
                    </div>
                    
                    <p style="color: #666; font-size: 14px; margin-top: 30px;">
                      Questions? Contact us at connect@lovebirds.agency
                    </p>
                  </div>
                `,
              });
            } catch (emailError) {
              console.error('Failed to send welcome email:', emailError);
            }
          }
        } else if (session.metadata?.type === 'collection_tip') {
          const tipId = session.metadata.tipId;
          const collectionId = session.metadata.collectionId;
          
          if (!tipId || !collectionId) {
            console.error('Missing required metadata in collection tip session');
            return res.status(400).json({ error: 'Missing metadata' });
          }
          
          // Update tip status
          await storage.updateCollectionTipStatus(tipId, 'paid', session.payment_intent);
          
          console.log(`Collection tip ${tipId} marked as paid for collection ${collectionId}`);
          
          // Optional: Send thank you email if user email is available
          // We can skip this for now to keep it simple
        }
      } catch (error) {
        console.error('Error processing checkout session:', error);
        return res.status(500).json({ error: 'Failed to process checkout' });
      }
    } else if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as any;
      
      try {
        const purchase = await storage.getPurchaseByPaymentIntent(paymentIntent.id);
        
        if (purchase) {
          const redemptionCode = generateRedemptionCode();
          await storage.updatePurchaseWithRedemption(purchase.id, redemptionCode);
          
          // If business exists and NOT using automatic split, create payout record (with idempotency)
          if (purchase.businessEntityId && purchase.revenueShareAmount) {
            const business = await storage.getBusinessEntity(purchase.businessEntityId);
            if (business && !business.useAutomaticSplit) {
              // Check if payout already exists for this purchase (idempotency)
              const existingPayout = await storage.getPayoutByPurchaseId(purchase.id);
              if (!existingPayout) {
                await storage.createPayout({
                  businessEntityId: purchase.businessEntityId,
                  purchaseId: purchase.id,
                  amount: purchase.revenueShareAmount,
                  status: 'pending',
                });
              }
            }
          }
          
          const user = await storage.getUser(purchase.userId);
          const pkg = await storage.getPackage(purchase.packageId);
          
          if (user && user.email && pkg && resend) {
            try {
              await resend.emails.send({
                from: 'connect@lovebirds.agency',
                to: user.email,
                subject: 'Your Lovebirds Package Purchase Confirmation',
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h1 style="color: #E91E63;">Purchase Confirmed! 💝</h1>
                    <p>Hi ${user.firstName},</p>
                    <p>Thank you for your purchase! Your date night package is ready to enjoy.</p>
                    
                    <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
                      <h2 style="margin-top: 0;">${pkg.name}</h2>
                      <p style="color: #666;">${pkg.description}</p>
                      <p><strong>Amount Paid:</strong> $${(purchase.amount / 100).toFixed(2)}</p>
                    </div>
                    
                    <div style="background: #fff3e0; padding: 20px; border-radius: 8px; border: 2px solid #ff9800; margin: 20px 0;">
                      <h3 style="margin-top: 0; color: #ff9800;">Your Redemption Code</h3>
                      <p style="font-size: 32px; font-weight: bold; text-align: center; letter-spacing: 3px; color: #E91E63; margin: 20px 0;">
                        ${redemptionCode}
                      </p>
                      <p style="color: #666; font-size: 14px;">
                        Show this code at the business location to redeem your package. 
                        You can also find this code in your purchase history on Lovebirds.
                      </p>
                    </div>
                    
                    <div style="background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%); border-left: 4px solid #E91E63; padding: 20px; border-radius: 8px; margin: 20px 0;">
                      <h3 style="color: #E91E63; margin-top: 0;">Share Your Date Night Memories!</h3>
                      <p style="color: #666; margin: 0;">
                        We'd love to see you enjoying your date night adventures! Share your photos on Instagram and tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> to inspire other couples. Your special moments could be featured on our page!
                      </p>
                    </div>
                    
                    <p style="color: #666; font-size: 14px; margin-top: 30px;">
                      Questions? Contact us at connect@lovebirds.agency
                    </p>
                  </div>
                `,
              });
            } catch (emailError) {
              console.error('Failed to send confirmation email:', emailError);
            }
          }
        }
      } catch (error) {
        console.error('Error processing payment intent:', error);
        return res.status(500).json({ error: 'Failed to process payment' });
      }
    }

    res.json({ received: true });
  });

  // Suggestion routes (PUBLIC - allows anonymous submissions)
  app.post('/api/suggestions', async (req: any, res) => {
    try {
      // Use authenticated user's ID if logged in, otherwise use a special anonymous ID
      // Anonymous suggestions will use userId: 'anonymous' which can be filtered/managed separately
      const userId = req.user?.claims?.sub || 'anonymous';
      
      console.log('[SUGGESTION] Creating suggestion for userId:', userId);
      
      const data = insertSuggestionSchema.parse({
        ...req.body,
        userId,
      });
      
      const suggestion = await storage.createSuggestion(data);
      console.log('[SUGGESTION] ✅ Successfully created suggestion:', suggestion.id);
      res.status(201).json(suggestion);
    } catch (error: any) {
      console.error("[SUGGESTION] ❌ Error creating suggestion:", error);
      
      // Handle validation errors
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid suggestion data", errors: error.errors });
      }
      
      // Check if this is a foreign key violation for the anonymous user
      // PostgreSQL error code 23503 = foreign_key_violation
      if (error?.code === '23503' && error?.constraint?.includes('suggestions_user_id')) {
        console.log('[SUGGESTION] Anonymous user not found, creating automatically...');
        try {
          // Create anonymous user if it doesn't exist
          await storage.upsertUser({
            id: 'anonymous',
            email: 'anonymous@lovebirds.agency',
            firstName: 'Anonymous',
            lastName: 'User',
            isAdmin: false,
          });
          
          // Retry suggestion creation by re-parsing the request body
          const retryData = insertSuggestionSchema.parse({
            ...req.body,
            userId: 'anonymous',
          });
          const suggestion = await storage.createSuggestion(retryData);
          console.log('[SUGGESTION] ✅ Created anonymous user and suggestion:', suggestion.id);
          return res.status(201).json(suggestion);
        } catch (retryError: any) {
          console.error('[SUGGESTION] Failed to retry after creating anonymous user:', retryError);
          if (retryError instanceof z.ZodError) {
            return res.status(400).json({ message: "Invalid suggestion data", errors: retryError.errors });
          }
          return res.status(500).json({ message: "Failed to create suggestion. Please try again." });
        }
      }
      
      // Generic error handler for all other errors
      res.status(500).json({ message: "Failed to create suggestion" });
    }
  });

  app.get('/api/suggestions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const suggestions = await storage.getSuggestionsByUserId(userId);
      res.json(suggestions);
    } catch (error) {
      console.error("Error fetching suggestions:", error);
      res.status(500).json({ message: "Failed to fetch suggestions" });
    }
  });

  // Admin user management routes
  app.get('/api/admin/users', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsersWithStats();
      res.json(users);
    } catch (error) {
      console.error("Error fetching all users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch('/api/admin/users/:id/status', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.params.id;
      const currentUserId = req.user.claims.sub;
      const { action } = req.body;

      if (userId === currentUserId) {
        return res.status(403).json({ message: "You cannot modify your own account status" });
      }

      if (!['suspend', 'unsuspend', 'deactivate', 'reactivate'].includes(action)) {
        return res.status(400).json({ message: "Invalid action. Must be 'suspend', 'unsuspend', 'deactivate', or 'reactivate'" });
      }

      let updatedUser;
      switch (action) {
        case 'suspend':
          updatedUser = await storage.suspendUser(userId);
          break;
        case 'unsuspend':
          updatedUser = await storage.unsuspendUser(userId);
          break;
        case 'deactivate':
          updatedUser = await storage.deactivateUser(userId);
          break;
        case 'reactivate':
          updatedUser = await storage.reactivateUser(userId);
          break;
      }

      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user status:", error);
      res.status(500).json({ message: "Failed to update user status" });
    }
  });

  app.patch('/api/admin/users/:id/role', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.params.id;
      const currentUserId = req.user.claims.sub;
      const { isAdmin, isBusiness } = req.body;

      if (userId === currentUserId) {
        return res.status(403).json({ message: "You cannot modify your own role" });
      }

      if (typeof isAdmin !== 'boolean' && typeof isBusiness !== 'boolean') {
        return res.status(400).json({ message: "Must provide isAdmin or isBusiness boolean value" });
      }

      const updateData: Partial<UpsertUser> = { updatedAt: new Date() };
      if (typeof isAdmin === 'boolean') updateData.isAdmin = isAdmin;
      if (typeof isBusiness === 'boolean') updateData.isBusiness = isBusiness;

      const updatedUser = await storage.updateUser(userId, updateData);
      
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  app.delete('/api/admin/users/:id', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.params.id;
      const currentUserId = req.user.claims.sub;

      if (userId === currentUserId) {
        return res.status(403).json({ message: "You cannot delete your own account" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      await storage.deleteUserAndDependents(userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Admin suggestion routes
  app.get('/api/admin/suggestions', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const suggestions = await storage.getSuggestions();
      res.json(suggestions);
    } catch (error) {
      console.error("Error fetching all suggestions:", error);
      res.status(500).json({ message: "Failed to fetch suggestions" });
    }
  });

  app.patch('/api/admin/suggestions/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      // Validate request body - currently only supports status updates
      const updateSchema = z.object({
        status: z.string(),
      });
      const validatedData = updateSchema.parse(req.body);
      
      const result = await storage.updateSuggestionStatus(req.params.id, validatedData.status);
      if (!result) {
        return res.status(404).json({ message: "Suggestion not found" });
      }
      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", details: error.errors });
      }
      console.error("Error updating suggestion:", error);
      res.status(500).json({ message: "Failed to update suggestion" });
    }
  });

  app.delete('/api/admin/suggestions/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteSuggestion(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting suggestion:", error);
      res.status(500).json({ message: "Failed to delete suggestion" });
    }
  });

  app.post('/api/admin/suggestions/:id/convert-to-prospect', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const suggestion = await storage.getSuggestion(req.params.id);
      if (!suggestion) {
        return res.status(404).json({ error: "Suggestion not found" });
      }

      if (!suggestion.website) {
        return res.status(400).json({ error: "Suggestion must have a website URL to be converted" });
      }

      // Convert the suggestion to a prospect business
      const prospect = await storage.convertSuggestionToProspect(req.params.id);
      
      res.json(prospect);
    } catch (error: any) {
      console.error("Error converting suggestion to prospect:", error);
      res.status(500).json({ error: error.message || "Failed to convert suggestion to prospect" });
    }
  });

  // Partner contact routes
  app.post('/api/partners', async (req, res) => {
    try {
      const contactData = insertPartnerContactSchema.parse(req.body);
      const contact = await storage.createPartnerContact(contactData);
      res.status(201).json(contact);
    } catch (error) {
      console.error("Error creating partner contact:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create partner contact" });
    }
  });

  app.get('/api/admin/partners', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const contacts = await storage.getPartnerContacts();
      res.json(contacts);
    } catch (error) {
      console.error("Error fetching partner contacts:", error);
      res.status(500).json({ message: "Failed to fetch partner contacts" });
    }
  });

  app.post('/api/admin/partners/:id/approve', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      console.log('[APPROVE] Starting approval for partner:', req.params.id);
      
      const contact = await storage.getPartnerContact(req.params.id);
      if (!contact) {
        console.log('[APPROVE] Partner contact not found');
        return res.status(404).json({ message: "Partner contact not found" });
      }
      console.log('[APPROVE] Found contact:', contact.businessName);

      // Create/upsert user with business role
      console.log('[APPROVE] Creating/upserting user for email:', contact.email);
      const businessUser = await storage.upsertUser({
        email: contact.email,
        firstName: contact.contactName.split(' ')[0] || contact.contactName,
        lastName: contact.contactName.split(' ').slice(1).join(' ') || '',
        isBusiness: true,
      });
      console.log('[APPROVE] User created:', businessUser.id);

      // Create or update business entity
      console.log('[APPROVE] Creating/updating business entity');
      const existingEntity = await storage.getBusinessEntityByUserId(businessUser.id);
      if (existingEntity) {
        console.log('[APPROVE] Business entity already exists, updating:', existingEntity.id);
        await storage.updateBusinessEntity(existingEntity.id, {
          businessName: contact.businessName,
          businessType: contact.businessType,
          location: contact.location,
          website: contact.website || undefined,
          contactEmail: contact.email,
          contactPhone: contact.phone || undefined,
          description: contact.message || undefined,
          isActive: true,
        });
      } else {
        console.log('[APPROVE] Creating new business entity');
        await storage.createBusinessEntity({
          userId: businessUser.id,
          businessName: contact.businessName,
          businessType: contact.businessType,
          location: contact.location,
          website: contact.website || undefined,
          contactEmail: contact.email,
          contactPhone: contact.phone || undefined,
          description: contact.message || undefined,
          isActive: true,
        });
      }
      console.log('[APPROVE] Business entity created/updated');

      // Update contact status and link to user
      const updatedContact = await storage.updatePartnerContactStatus(
        req.params.id,
        'approved',
        businessUser.id
      );

      // Send approval email notification
      if (resend) {
        try {
          const dashboardUrl = `https://lovebirds.agency/api/login?returnTo=/partner-dashboard`;
          const loginUrl = `https://lovebirds.agency/api/login`;
          
          await resend.emails.send({
            from: 'Lovebirds <connect@lovebirds.agency>',
            to: contact.email,
            subject: 'Welcome to Lovebirds - Your Partner Application Approved!',
            html: `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                  body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f9fafb; }
                  .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
                  .header { background: linear-gradient(135deg, #ec4899 0%, #f97316 100%); padding: 40px 30px; text-align: center; }
                  .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 700; font-family: 'Playfair Display', serif; }
                  .content { padding: 40px 30px; }
                  .content h2 { color: #1f2937; margin-top: 0; font-size: 20px; font-weight: 600; }
                  .content p { color: #4b5563; margin: 16px 0; }
                  .button { display: inline-block; background: linear-gradient(135deg, #ec4899 0%, #f97316 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 20px 0; }
                  .info-box { background: #f3f4f6; border-left: 4px solid #ec4899; padding: 16px; margin: 20px 0; border-radius: 4px; }
                  .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; border-top: 1px solid #e5e7eb; }
                  .step { margin: 16px 0; padding-left: 24px; position: relative; }
                  .step::before { content: '✓'; position: absolute; left: 0; color: #ec4899; font-weight: bold; }
                  ul { padding-left: 20px; }
                  li { margin: 8px 0; color: #4b5563; }
                </style>
              </head>
              <body>
                <div class="container">
                  <div class="header">
                    <h1>Welcome to Lovebirds!</h1>
                  </div>
                  <div class="content">
                    <h2>Great News, ${contact.contactName}!</h2>
                    <p>We're thrilled to let you know that <strong>${contact.businessName}</strong> has been approved as a Lovebirds partner!</p>
                    
                    <p>You now have access to your exclusive Partner Dashboard where you can:</p>
                    <ul>
                      <li>View real-time revenue analytics and booking statistics</li>
                      <li>Manage your promo codes and track performance</li>
                      <li>View complete transaction history</li>
                      <li>Update your business profile and contact information</li>
                    </ul>

                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${dashboardUrl}" class="button">Access Your Partner Dashboard →</a>
                    </div>

                    <div class="info-box">
                      <strong>How to Get Started:</strong>
                      <div class="step">Visit <a href="${loginUrl}">lovebirds.agency</a> and click "Log in with Replit"</div>
                      <div class="step">Use your email: <strong>${contact.email}</strong></div>
                      <div class="step">Navigate to the Partner Dashboard from the menu</div>
                      <div class="step">Start tracking your performance and earnings!</div>
                    </div>

                    <p><strong>Your Business Details:</strong></p>
                    <ul>
                      <li><strong>Business Name:</strong> ${contact.businessName}</li>
                      <li><strong>Business Type:</strong> ${contact.businessType}</li>
                      <li><strong>Location:</strong> ${contact.location}</li>
                      ${contact.website ? `<li><strong>Website:</strong> <a href="${contact.website}">${contact.website}</a></li>` : ''}
                    </ul>

                    <p style="margin-top: 30px;">If you have any questions or need assistance getting started, please don't hesitate to reach out.</p>
                    
                    <div class="info-box" style="background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%); border-left: 4px solid #ec4899;">
                      <strong style="color: #ec4899; font-size: 16px;">Help Us Spread the Love!</strong>
                      <p style="margin: 10px 0 0 0;">Encourage your customers to share their date night experiences on Instagram! Ask them to tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> - it helps build awareness for your business and the Lovebirds platform. Featured photos could bring more couples to your door!</p>
                    </div>
                    
                    <p style="color: #1f2937; font-weight: 600;">Welcome to the Lovebirds family!</p>
                  </div>
                  <div class="footer">
                    <p>Lovebirds - Helping couples discover unforgettable date experiences</p>
                    <p><a href="mailto:connect@lovebirds.agency" style="color: #ec4899; text-decoration: none;">connect@lovebirds.agency</a></p>
                  </div>
                </div>
              </body>
              </html>
            `,
          });
          console.log(`✅ Approval email sent to ${contact.email} for ${contact.businessName}`);
        } catch (emailError) {
          console.error("Error sending approval email:", emailError);
          // Don't fail the approval if email fails - just log it
        }
      }

      res.json({
        contact: updatedContact,
        user: businessUser,
        message: 'Partner approved successfully. Business account created.',
      });
    } catch (error) {
      console.error("Error approving partner:", error);
      res.status(500).json({ message: "Failed to approve partner" });
    }
  });

  // Direct partner account creation (bypasses contact form + approval flow)
  app.post('/api/admin/create-partner-direct', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { email, businessName, contactName, businessType, location, website, phone, description } = req.body;
      
      console.log('[CREATE-PARTNER] Creating partner account for:', email);
      
      // Validate required fields
      if (!email || !businessName || !contactName || !businessType || !location) {
        return res.status(400).json({ 
          message: "Missing required fields: email, businessName, contactName, businessType, location" 
        });
      }
      
      // Create/upsert user
      const businessUser = await storage.upsertUser({
        email,
        firstName: contactName.split(' ')[0] || contactName,
        lastName: contactName.split(' ').slice(1).join(' ') || '',
        isBusiness: true,
      });
      console.log('[CREATE-PARTNER] User created:', businessUser.id);
      
      // Create or update business entity
      const existingEntity = await storage.getBusinessEntityByUserId(businessUser.id);
      if (existingEntity) {
        console.log('[CREATE-PARTNER] Updating existing business entity');
        await storage.updateBusinessEntity(existingEntity.id, {
          businessName,
          businessType,
          location,
          website: website || undefined,
          contactEmail: email,
          contactPhone: phone || undefined,
          description: description || undefined,
          isActive: true,
        });
      } else {
        console.log('[CREATE-PARTNER] Creating new business entity');
        await storage.createBusinessEntity({
          userId: businessUser.id,
          businessName,
          businessType,
          location,
          website: website || undefined,
          contactEmail: email,
          contactPhone: phone || undefined,
          description: description || undefined,
          isActive: true,
        });
      }
      
      console.log('[CREATE-PARTNER] ✅ Partner account created successfully');
      
      res.json({
        success: true,
        user: businessUser,
        message: `Partner account created successfully. User can now log in with ${email}`,
      });
    } catch (error) {
      console.error("Error creating partner account:", error);
      res.status(500).json({ message: "Failed to create partner account", error: String(error) });
    }
  });

  // TEMPORARY BYPASS: Approve partners without auth (while auth is broken)
  // Use: POST /api/admin/partners/:id/approve-emergency?token=ADMIN_BYPASS_2024
  app.post('/api/admin/partners/:id/approve-emergency', async (req: any, res) => {
    try {
      // Simple token check
      if (req.query.token !== 'ADMIN_BYPASS_2024') {
        return res.status(403).json({ message: "Invalid token" });
      }

      console.log('[APPROVE-EMERGENCY] Starting emergency approval for partner:', req.params.id);
      
      const contact = await storage.getPartnerContact(req.params.id);
      if (!contact) {
        console.log('[APPROVE-EMERGENCY] Partner contact not found');
        return res.status(404).json({ message: "Partner contact not found" });
      }
      console.log('[APPROVE-EMERGENCY] Found contact:', contact.businessName);

      // Create/upsert user with business role
      const businessUser = await storage.upsertUser({
        email: contact.email,
        firstName: contact.contactName.split(' ')[0] || contact.contactName,
        lastName: contact.contactName.split(' ').slice(1).join(' ') || '',
        isBusiness: true,
      });
      console.log('[APPROVE-EMERGENCY] User created:', businessUser.id);

      // Check if business entity already exists
      const existingEntity = await storage.getBusinessEntityByUserId(businessUser.id);
      
      if (!existingEntity) {
        // Create business entity
        await storage.createBusinessEntity({
          userId: businessUser.id,
          businessName: contact.businessName,
          businessType: contact.businessType,
          location: contact.location,
          website: contact.website || undefined,
          contactEmail: contact.email,
          contactPhone: contact.phone || undefined,
          description: contact.message || undefined,
          isActive: true,
        });
        console.log('[APPROVE-EMERGENCY] Business entity created');
      } else {
        console.log('[APPROVE-EMERGENCY] Business entity already exists:', existingEntity.id);
      }

      // Update contact status and link to user
      const updatedContact = await storage.updatePartnerContactStatus(
        req.params.id,
        'approved',
        businessUser.id
      );

      console.log('[APPROVE-EMERGENCY] Partner approved successfully');
      res.json({ message: "Partner approved successfully", contact: updatedContact });
    } catch (error) {
      console.error("[APPROVE-EMERGENCY] Error approving partner:", error);
      res.status(500).json({ message: "Failed to approve partner", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  app.post('/api/admin/partners/:id/reject', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const contact = await storage.updatePartnerContactStatus(req.params.id, 'rejected');
      if (!contact) {
        return res.status(404).json({ message: "Partner contact not found" });
      }
      res.json(contact);
    } catch (error) {
      console.error("Error rejecting partner:", error);
      res.status(500).json({ message: "Failed to reject partner" });
    }
  });

  app.delete('/api/admin/partners/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deletePartnerContact(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting partner contact:", error);
      res.status(500).json({ message: "Failed to delete partner contact" });
    }
  });

  app.post('/api/admin/partners/:id/resend-email', isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const contact = await storage.getPartnerContact(req.params.id);
      if (!contact) {
        return res.status(404).json({ message: "Partner contact not found" });
      }

      if (contact.status !== 'approved') {
        return res.status(400).json({ message: "Partner must be approved to send email" });
      }

      if (!resend) {
        return res.status(503).json({ message: "Email service not configured" });
      }

      try {
        const dashboardUrl = `https://lovebirds.agency/api/login?returnTo=/partner-dashboard`;
        const loginUrl = `https://lovebirds.agency/api/login`;
        
        await resend.emails.send({
          from: 'Lovebirds <connect@lovebirds.agency>',
          to: contact.email,
          subject: 'Welcome to Lovebirds - Your Partner Application Approved!',
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f9fafb; }
                .container { max-width: 600px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
                .header { background: linear-gradient(135deg, #ec4899 0%, #f97316 100%); padding: 40px 30px; text-align: center; }
                .header h1 { color: white; margin: 0; font-size: 28px; font-weight: 700; font-family: 'Playfair Display', serif; }
                .content { padding: 40px 30px; }
                .content h2 { color: #1f2937; margin-top: 0; font-size: 20px; font-weight: 600; }
                .content p { color: #4b5563; margin: 16px 0; }
                .button { display: inline-block; background: linear-gradient(135deg, #ec4899 0%, #f97316 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; margin: 20px 0; }
                .info-box { background: #f3f4f6; border-left: 4px solid #ec4899; padding: 16px; margin: 20px 0; border-radius: 4px; }
                .footer { background: #f9fafb; padding: 30px; text-align: center; color: #6b7280; font-size: 14px; border-top: 1px solid #e5e7eb; }
                .step { margin: 16px 0; padding-left: 24px; position: relative; }
                .step::before { content: '✓'; position: absolute; left: 0; color: #ec4899; font-weight: bold; }
                ul { padding-left: 20px; }
                li { margin: 8px 0; color: #4b5563; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>Welcome to Lovebirds!</h1>
                </div>
                <div class="content">
                  <h2>Great News, ${contact.contactName}!</h2>
                  <p>We're thrilled to let you know that <strong>${contact.businessName}</strong> has been approved as a Lovebirds partner!</p>
                  
                  <p>You now have access to your exclusive Partner Dashboard where you can:</p>
                  <ul>
                    <li>View real-time revenue analytics and booking statistics</li>
                    <li>Manage your promo codes and track performance</li>
                    <li>View complete transaction history</li>
                    <li>Update your business profile and contact information</li>
                  </ul>

                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${dashboardUrl}" class="button">Access Your Partner Dashboard →</a>
                  </div>

                  <div class="info-box">
                    <strong>How to Get Started:</strong>
                    <div class="step">Visit <a href="${loginUrl}">lovebirds.agency</a> and click "Log in with Replit"</div>
                    <div class="step">Use your email: <strong>${contact.email}</strong></div>
                    <div class="step">Navigate to the Partner Dashboard from the menu</div>
                    <div class="step">Start tracking your performance and earnings!</div>
                  </div>

                  <p><strong>Your Business Details:</strong></p>
                  <ul>
                    <li><strong>Business Name:</strong> ${contact.businessName}</li>
                    <li><strong>Business Type:</strong> ${contact.businessType}</li>
                    <li><strong>Location:</strong> ${contact.location}</li>
                    ${contact.website ? `<li><strong>Website:</strong> <a href="${contact.website}">${contact.website}</a></li>` : ''}
                  </ul>

                  <p style="margin-top: 30px;">If you have any questions or need assistance getting started, please don't hesitate to reach out.</p>
                  
                  <div class="info-box" style="background: linear-gradient(135deg, #f8f9fa 0%, #fff 100%); border-left: 4px solid #ec4899;">
                    <strong style="color: #ec4899; font-size: 16px;">Help Us Spread the Love!</strong>
                    <p style="margin: 10px 0 0 0;">Encourage your customers to share their date night experiences on Instagram! Ask them to tag <strong>@LovebirdsAgency</strong> with <strong>#LovebirdsDateNight</strong> - it helps build awareness for your business and the Lovebirds platform. Featured photos could bring more couples to your door!</p>
                  </div>
                  
                  <p style="color: #1f2937; font-weight: 600;">Welcome to the Lovebirds family!</p>
                </div>
                <div class="footer">
                  <p>Lovebirds - Helping couples discover unforgettable date experiences</p>
                  <p><a href="mailto:connect@lovebirds.agency" style="color: #ec4899; text-decoration: none;">connect@lovebirds.agency</a></p>
                </div>
              </div>
            </body>
            </html>
          `,
        });
        console.log(`✅ Approval email resent to ${contact.email} for ${contact.businessName}`);
        return res.json({ message: 'Email sent successfully' });
      } catch (emailError) {
        console.error("Error sending approval email:", emailError);
        return res.status(500).json({ message: "Failed to send email" });
      }
    } catch (error) {
      console.error("Error resending approval email:", error);
      res.status(500).json({ message: "Failed to resend email" });
    }
  });

  // Admin partner management endpoints
  // Get partner's business entity by contact ID
  app.get('/api/admin/partners/:id/business', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const contact = await storage.getPartnerContact(req.params.id);
      
      if (!contact) {
        return res.status(404).json({ message: "Partner contact not found" });
      }
      
      if (!contact.userId) {
        return res.status(404).json({ message: "Partner not yet approved" });
      }
      
      const business = await storage.getBusinessEntityByUserId(contact.userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      res.json(business);
    } catch (error) {
      console.error("Error fetching partner business entity:", error);
      res.status(500).json({ message: "Failed to fetch business entity" });
    }
  });

  // Update partner's business entity by contact ID
  app.patch('/api/admin/partners/:id/business', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const contact = await storage.getPartnerContact(req.params.id);
      
      if (!contact) {
        return res.status(404).json({ message: "Partner contact not found" });
      }
      
      if (!contact.userId) {
        return res.status(404).json({ message: "Partner not yet approved" });
      }
      
      const business = await storage.getBusinessEntityByUserId(contact.userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const { businessName, businessType, location, website, description, contactEmail, contactPhone } = req.body;
      
      const updated = await storage.updateBusinessEntity(business.id, {
        businessName,
        businessType,
        location,
        website,
        description,
        contactEmail,
        contactPhone,
      });
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating partner business entity:", error);
      res.status(500).json({ message: "Failed to update business entity" });
    }
  });

  // Get partner's revenue stats by contact ID
  app.get('/api/admin/partners/:id/revenue-stats', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const contact = await storage.getPartnerContact(req.params.id);
      
      if (!contact) {
        return res.status(404).json({ message: "Partner contact not found" });
      }
      
      if (!contact.userId) {
        return res.status(404).json({ message: "Partner not yet approved" });
      }
      
      const business = await storage.getBusinessEntityByUserId(contact.userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const stats = await storage.getBusinessRevenueStats(business.id);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching partner revenue stats:", error);
      res.status(500).json({ message: "Failed to fetch revenue stats" });
    }
  });

  // Get partner's promo codes by contact ID
  app.get('/api/admin/partners/:id/promo-codes', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const contact = await storage.getPartnerContact(req.params.id);
      
      if (!contact) {
        return res.status(404).json({ message: "Partner contact not found" });
      }
      
      if (!contact.userId) {
        return res.status(404).json({ message: "Partner not yet approved" });
      }
      
      const business = await storage.getBusinessEntityByUserId(contact.userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const promoCodes = await storage.getPromoCodesByBusinessId(business.id);
      res.json(promoCodes);
    } catch (error) {
      console.error("Error fetching partner promo codes:", error);
      res.status(500).json({ message: "Failed to fetch promo codes" });
    }
  });

  // Get partner's transactions by contact ID
  app.get('/api/admin/partners/:id/transactions', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const contact = await storage.getPartnerContact(req.params.id);
      
      if (!contact) {
        return res.status(404).json({ message: "Partner contact not found" });
      }
      
      if (!contact.userId) {
        return res.status(404).json({ message: "Partner not yet approved" });
      }
      
      const business = await storage.getBusinessEntityByUserId(contact.userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const transactions = await storage.getTransactionsByBusinessId(business.id);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching partner transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Partnership Tier routes
  // Public route to get active tiers (shown on /partners page)
  app.get('/api/partner-tiers', async (req, res) => {
    try {
      const tiers = await storage.getActivePartnershipTiers();
      res.json(tiers);
    } catch (error) {
      console.error("Error fetching partnership tiers:", error);
      res.status(500).json({ message: "Failed to fetch partnership tiers" });
    }
  });

  // Admin routes for partnership tier management
  app.get('/api/admin/partner-tiers', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const tiers = await storage.getPartnershipTiers();
      res.json(tiers);
    } catch (error) {
      console.error("Error fetching partnership tiers:", error);
      res.status(500).json({ message: "Failed to fetch partnership tiers" });
    }
  });

  app.post('/api/admin/partner-tiers', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertPartnershipTierSchema.parse(req.body);
      const tier = await storage.createPartnershipTier(data);
      res.json(tier);
    } catch (error: any) {
      console.error("Error creating partnership tier:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid tier data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create partnership tier" });
    }
  });

  app.patch('/api/admin/partner-tiers/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const data = insertPartnershipTierSchema.partial().parse(req.body);
      const tier = await storage.updatePartnershipTier(req.params.id, data);
      if (!tier) {
        return res.status(404).json({ message: "Partnership tier not found" });
      }
      res.json(tier);
    } catch (error: any) {
      console.error("Error updating partnership tier:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid tier data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update partnership tier" });
    }
  });

  app.delete('/api/admin/partner-tiers/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deletePartnershipTier(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting partnership tier:", error);
      res.status(500).json({ message: "Failed to delete partnership tier" });
    }
  });

  // Object Storage routes (from javascript_object_storage blueprint)
  // Endpoint for serving objects with ACL check
  app.get("/objects/:objectPath(*)", async (req: any, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const userId = req.user?.claims?.sub;
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error accessing object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Endpoint for getting upload URL (admin only)
  app.post("/api/objects/upload", isAuthenticated, isAdmin, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Endpoint for setting ACL policy after upload (admin only)
  app.put("/api/activity-images", isAuthenticated, isAdmin, async (req: any, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }
    const userId = req.user?.claims?.sub;
    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: userId,
          visibility: "public",
        },
      );
      res.status(200).json({ objectPath });
    } catch (error) {
      console.error("Error setting activity image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // One-time admin setup endpoint - Visit this URL once after republishing to grant yourself admin access
  app.get("/api/setup-admin", isAuthenticated, async (req: any, res) => {
    try {
      const userEmail = req.user?.claims?.email;
      
      // Only allow specific email to use this endpoint
      if (userEmail !== 'familianare@gmail.com') {
        return res.status(403).json({ error: "Not authorized to use this setup endpoint" });
      }

      // Update user to be admin
      const userId = req.user.claims.sub;
      const updatedUser = await storage.updateUser(userId, { isAdmin: true });
      
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ 
        success: true,
        message: "Admin access granted! You can now access the admin panel.",
        user: {
          email: updatedUser.email,
          isAdmin: updatedUser.isAdmin
        }
      });
    } catch (error) {
      console.error("Error setting up admin:", error);
      res.status(500).json({ error: "Failed to set up admin access" });
    }
  });

  // One-time seed endpoint (admin only) - Run this once to populate production database with all 60 activities
  app.post("/api/admin/seed-database", isAuthenticated, isAdmin, async (req, res) => {
    try {
      // Run the full seed script from server/seed.ts
      await seed();
      
      res.json({ 
        success: true,
        message: "Database seeded successfully with all activities, categories, tiers, and prospects!"
      });
    } catch (error) {
      console.error("Error seeding database:", error);
      res.status(500).json({ error: "Failed to seed database" });
    }
  });

  // Fetch multiple business photos from Google Places (PUBLIC) - returns up to 3 photos
  // This is used by the public /suggest form
  app.post("/api/fetch-business-photo", async (req, res) => {
    try {
      if (!process.env.GOOGLE_PLACES_API_KEY) {
        return res.status(400).json({ error: "GOOGLE_PLACES_API_KEY not configured" });
      }

      const { businessName, address } = req.body;
      
      if (!businessName || !address) {
        return res.status(400).json({ error: "businessName and address are required" });
      }

      console.log(`[PUBLIC] Fetching photos for ${businessName} at ${address}...`);
      const photoUrls = await getBusinessPhotos(businessName, address, 3);
      
      if (!photoUrls || photoUrls.length === 0) {
        return res.status(404).json({ error: "No photos found for this business" });
      }

      res.json({ success: true, photoUrls });
    } catch (error) {
      console.error("Error fetching business photo:", error);
      res.status(500).json({ error: "Failed to fetch business photo" });
    }
  });

  // Fetch multiple business photos from Google Places (admin only) - returns up to 3 photos
  app.post("/api/admin/fetch-business-photo", isAuthenticated, isAdmin, async (req, res) => {
    try {
      if (!process.env.GOOGLE_PLACES_API_KEY) {
        return res.status(400).json({ error: "GOOGLE_PLACES_API_KEY not configured" });
      }

      const { businessName, address } = req.body;
      
      if (!businessName || !address) {
        return res.status(400).json({ error: "businessName and address are required" });
      }

      console.log(`[ADMIN] Fetching photos for ${businessName} at ${address}...`);
      const photoUrls = await getBusinessPhotos(businessName, address, 3);
      
      if (!photoUrls || photoUrls.length === 0) {
        return res.status(404).json({ error: "No photos found for this business" });
      }

      res.json({ success: true, photoUrls });
    } catch (error) {
      console.error("Error fetching business photo:", error);
      res.status(500).json({ error: "Failed to fetch business photo" });
    }
  });

  // Update activity images with real Google Places photos (admin only)
  app.post("/api/admin/update-activity-images", isAuthenticated, isAdmin, async (req, res) => {
    try {
      if (!process.env.GOOGLE_PLACES_API_KEY) {
        return res.status(400).json({ error: "GOOGLE_PLACES_API_KEY not configured" });
      }

      // Get all activities with their prospect businesses
      const allActivities = await storage.getActivities();
      const prospectBusinesses = await storage.getProspectBusinesses({});

      let updated = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const activity of allActivities) {
        if (!activity.prospectBusinessId) {
          continue;
        }

        const prospect = prospectBusinesses.find(p => p.id === activity.prospectBusinessId);
        if (!prospect || !prospect.address) {
          failed++;
          errors.push(`${activity.title}: No prospect or address found`);
          continue;
        }

        try {
          console.log(`Fetching photo for ${prospect.businessName}...`);
          const photoUrl = await getBusinessPhoto(prospect.businessName, prospect.address);
          
          if (photoUrl) {
            await storage.updateActivity(activity.id, { imageUrl: photoUrl });
            updated++;
            console.log(`✓ Updated ${prospect.businessName}`);
          } else {
            failed++;
            errors.push(`${activity.title}: No photo found`);
            console.log(`✗ No photo for ${prospect.businessName}`);
          }

          // Add delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (error) {
          failed++;
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          errors.push(`${activity.title}: ${errorMsg}`);
          console.error(`✗ Error for ${prospect.businessName}:`, error);
        }
      }

      res.json({
        success: true,
        message: `Updated ${updated} activity images`,
        stats: {
          total: allActivities.length,
          updated,
          failed,
          errors: errors.slice(0, 10), // Show first 10 errors
        }
      });
    } catch (error) {
      console.error("Error updating activity images:", error);
      res.status(500).json({ error: "Failed to update activity images" });
    }
  });

  // ORIGINAL LONG SEED ENDPOINT REPLACED - keeping for reference if needed
  app.post("/api/admin/seed-database-OLD", isAuthenticated, isAdmin, async (req, res) => {
    try {
      // Check what data already exists
      const existingCategories = await storage.getCategories();
      const existingTiers = await storage.getPartnershipTiers();
      const existingChallenges = await storage.getChallenges();
      const existingBadges = await storage.getBadges();
      
      // Determine what needs to be seeded
      const needCategories = existingCategories.length === 0;
      const needTiers = existingTiers.length === 0;
      const needChallenges = existingChallenges.length === 0;
      const needBadges = existingBadges.length === 0;
      
      if (!needCategories && !needTiers && !needChallenges && !needBadges) {
        return res.status(400).json({ 
          error: "Database already contains all seed data.",
          stats: {
            categories: existingCategories.length,
            tiers: existingTiers.length,
            challenges: existingChallenges.length,
            badges: existingBadges.length
          }
        });
      }

      const seedData = {
        categories: [
          { name: "Romantic", description: "Intimate and heartfelt experiences", icon: "Heart" },
          { name: "Adventurous", description: "Exciting outdoor activities", icon: "Compass" },
          { name: "Foodie", description: "Culinary experiences", icon: "UtensilsCrossed" },
          { name: "Cultural", description: "Arts, music, and cultural events", icon: "Palette" },
          { name: "Relaxing", description: "Peaceful and calming activities", icon: "Waves" },
          { name: "Active", description: "Energetic and sporty dates", icon: "Activity" },
        ],
        activities: [
          {
            categoryName: "Romantic",
            title: "Sunset Picnic at the Park",
            description: "Pack a basket with your favorite snacks and wine, find a cozy spot in the park, and watch the sunset together. Don't forget a blanket and some good music!",
            location: "Central Park",
            imageUrl: "https://images.unsplash.com/photo-1506953823976-52e1fdc0149a?w=800&auto=format&fit=crop",
            priceRange: "budget",
            timeOfDay: "evening",
            duration: "2-4h",
            latitude: 40.7829,
            longitude: -73.9654
          },
          {
            categoryName: "Romantic",
            title: "Stargazing Night",
            description: "Drive to a location away from city lights, bring blankets and hot chocolate, and spend the evening identifying constellations and watching for shooting stars.",
            location: "Dark Sky Observatory",
            imageUrl: "https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800&auto=format&fit=crop",
            priceRange: "free",
            timeOfDay: "night",
            duration: "2-4h"
          },
          {
            categoryName: "Adventurous",
            title: "Hot Air Balloon Ride",
            description: "Experience breathtaking views from above as you float peacefully through the sky. This unforgettable adventure offers stunning panoramas and a unique perspective of your city.",
            location: "Countryside Valley",
            imageUrl: "https://images.unsplash.com/photo-1498036882173-b41c28a8ba34?w=800&auto=format&fit=crop",
            priceRange: "splurge",
            timeOfDay: "morning",
            duration: "4+h"
          },
          {
            categoryName: "Adventurous",
            title: "Rock Climbing Session",
            description: "Challenge yourselves at an indoor climbing gym or outdoor climbing spot. Work together to conquer routes and support each other through the challenges.",
            location: "Summit Climbing Gym",
            imageUrl: "https://images.unsplash.com/photo-1522163182402-834f871fd851?w=800&auto=format&fit=crop",
            priceRange: "moderate",
            timeOfDay: "afternoon",
            duration: "2-4h",
            latitude: 40.7580,
            longitude: -73.9855
          },
          {
            categoryName: "Foodie",
            title: "Cooking Class for Two",
            description: "Learn to prepare a new cuisine together in a fun, hands-on cooking class. You'll create delicious dishes and take home new recipes to recreate at home.",
            location: "Culinary Institute Downtown",
            imageUrl: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&auto=format&fit=crop",
            priceRange: "moderate",
            timeOfDay: "evening",
            duration: "2-4h",
            latitude: 40.7489,
            longitude: -73.9680
          },
          {
            categoryName: "Foodie",
            title: "Wine Tasting Tour",
            description: "Spend an afternoon sampling local wines at a nearby vineyard. Learn about the winemaking process while enjoying delicious pairings and beautiful scenery.",
            location: "Napa Valley Vineyard",
            imageUrl: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&auto=format&fit=crop",
            priceRange: "splurge",
            timeOfDay: "afternoon",
            duration: "4+h"
          },
          {
            categoryName: "Cultural",
            title: "Art Museum Date",
            description: "Explore fascinating exhibits together and discuss your favorite pieces. Many museums offer evening hours and special exhibitions perfect for a cultural date night.",
            location: "Metropolitan Museum of Art",
            imageUrl: "https://images.unsplash.com/photo-1564399579883-451a5d44ec08?w=800&auto=format&fit=crop",
            priceRange: "moderate",
            timeOfDay: "afternoon",
            duration: "2-4h",
            latitude: 40.7794,
            longitude: -73.9632
          },
          {
            categoryName: "Cultural",
            title: "Live Jazz Night",
            description: "Enjoy smooth jazz at an intimate venue while sipping cocktails. Many jazz clubs offer dinner service, making it a complete evening experience.",
            location: "Blue Note Jazz Club",
            imageUrl: "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=800&auto=format&fit=crop",
            priceRange: "moderate",
            timeOfDay: "night",
            duration: "2-4h",
            latitude: 40.7308,
            longitude: -74.0001
          },
          {
            categoryName: "Relaxing",
            title: "Beach Sunset Walk",
            description: "Take a romantic stroll along the beach during golden hour. Feel the sand between your toes and watch the sun dip below the horizon together.",
            location: "Sunset Beach",
            imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop",
            priceRange: "free",
            timeOfDay: "evening",
            duration: "1-2h"
          },
          {
            categoryName: "Relaxing",
            title: "Couples Spa Day",
            description: "Indulge in massages, facials, and relaxation treatments together. Most spas offer couples packages that include access to saunas, hot tubs, and relaxation lounges.",
            location: "Serenity Spa & Wellness",
            imageUrl: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&auto=format&fit=crop",
            priceRange: "splurge",
            timeOfDay: "afternoon",
            duration: "4+h",
            latitude: 40.7614,
            longitude: -73.9776
          },
          {
            categoryName: "Active",
            title: "Kayaking Adventure",
            description: "Paddle through calm waters together, exploring hidden coves and enjoying the peaceful rhythm of the water. Perfect for morning or sunset outings.",
            location: "Lake Marina",
            imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop",
            priceRange: "moderate",
            timeOfDay: "morning",
            duration: "2-4h",
            latitude: 40.7282,
            longitude: -73.9942
          },
          {
            categoryName: "Active",
            title: "Bike Tour of the City",
            description: "Explore your city on two wheels! Rent bikes and discover hidden neighborhoods, street art, and charming cafes. Many cities offer guided bike tours too.",
            location: "City Bike Rental",
            imageUrl: "https://images.unsplash.com/photo-1571188654248-7a89213915f7?w=800&auto=format&fit=crop",
            priceRange: "budget",
            timeOfDay: "morning",
            duration: "2-4h",
            latitude: 40.7580,
            longitude: -73.9855
          }
        ]
      };

      const createdCategories: { [name: string]: Category } = {};
      const createdActivities = [];
      const createdTiers = [];
      const createdChallenges = [];
      const createdBadges = [];
      
      // Create categories if needed
      if (needCategories) {
        for (const cat of seedData.categories) {
          const category = await storage.createCategory(cat);
          createdCategories[cat.name] = category;
        }

        // Create activities
        for (const act of seedData.activities) {
          const category = createdCategories[act.categoryName];
          if (category) {
            const activity = await storage.createActivity({
              categoryId: category.id,
              title: act.title,
              description: act.description,
              location: act.location,
              imageUrl: act.imageUrl,
              imageUrls: [],
              priceRange: act.priceRange,
              timeOfDay: act.timeOfDay,
              duration: act.duration,
              latitude: act.latitude || null,
              longitude: act.longitude || null,
            });
            createdActivities.push(activity);
          }
        }
      }

      // Create partnership tiers if needed
      if (needTiers) {
        const partnershipTierData = [
          {
            name: "Starter Partner",
            slug: "starter",
            headline: "Perfect for small businesses getting started",
            description: "Get discovered by couples in your area with a basic listing that showcases your venue or service.",
            priceType: "flat" as const,
            priceAmount: 9900, // $99
            billingPeriod: "month" as const,
            features: [
              "Standard listing placement",
              "Up to 3 photos",
              "Basic business information",
              "Customer reviews",
              "Mobile-optimized listing"
            ],
            badgeLabel: null,
            isFeatured: false,
            isActive: true,
            sortOrder: 0,
          },
          {
            name: "Growth Spotlight",
            slug: "growth-spotlight",
            headline: "Stand out with enhanced visibility",
            description: "Boost your presence with priority placement and advanced features to attract more couples.",
            priceType: "flat" as const,
            priceAmount: 24900, // $249
            billingPeriod: "month" as const,
            features: [
              "Priority search placement",
              "Up to 7 high-quality photos",
              "Featured badge on listing",
              "Analytics dashboard",
              "Social media sharing tools",
              "Email support",
              "Seasonal promotion opportunities"
            ],
            badgeLabel: "MOST POPULAR",
            isFeatured: true,
            isActive: true,
            sortOrder: 1,
          },
          {
            name: "Premium Featured",
            slug: "premium-featured",
            headline: "Maximum exposure with custom solutions",
            description: "Top-tier visibility with dedicated support and custom marketing campaigns tailored to your business.",
            priceType: "custom" as const,
            priceAmount: null,
            billingPeriod: null,
            features: [
              "Top search result placement",
              "Unlimited photos and videos",
              "Exclusive 'Premium Partner' badge",
              "Dedicated account manager",
              "Custom marketing campaigns",
              "Priority customer support",
              "Quarterly business reviews",
              "Featured in email newsletters",
              "Homepage spotlight rotation"
            ],
            badgeLabel: "BEST VALUE",
            isFeatured: false,
            isActive: true,
            sortOrder: 2,
          },
          {
            name: "Revenue Share Partner",
            slug: "revenue-share",
            headline: "Pay only for results with performance-based pricing",
            description: "Zero upfront costs—earn together through a revenue-sharing model that aligns our success with yours.",
            priceType: "rev_share" as const,
            priceAmount: null,
            billingPeriod: null,
            features: [
              "No monthly fees",
              "Standard listing included",
              "10% platform fee on bookings (you keep 90%)",
              "Real-time tracking dashboard",
              "Perfect for seasonal businesses",
              "Easy redemption system",
              "Marketing support included"
            ],
            badgeLabel: null,
            isFeatured: false,
            isActive: true,
            sortOrder: 3,
          },
        ];

        for (const tierData of partnershipTierData) {
          const tier = await storage.createPartnershipTier(tierData);
          createdTiers.push(tier);
        }
      }

      // Create challenges if needed
      if (needChallenges) {
        const now = new Date();
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        
        const challengeData = [
          {
            title: "🍂 Cozy Fall Adventures",
            description: "Complete 2 dates this week featuring fall activities. Think apple picking, pumpkin patches, corn mazes, fall festivals, or scenic hikes with autumn views!",
            type: "weekly",
            requirementType: "complete_count",
            requirementValue: 2,
            pointsReward: 100,
            startDate: now,
            endDate: nextWeek,
            isActive: true
          },
          {
            title: "⚡ Weekend Date Warrior",
            description: "Complete 3 dates this weekend! Friday night, Saturday, and Sunday - make it a date night marathon. Any activities count!",
            type: "weekly",
            requirementType: "complete_count",
            requirementValue: 3,
            pointsReward: 200,
            startDate: now,
            endDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
            isActive: true
          },
          {
            title: "🍕 Foodie Explorer Challenge",
            description: "Try 3 different restaurant or dining experiences this week. New cuisines, food trucks, cooking classes, or wine tastings all count!",
            type: "weekly",
            requirementType: "complete_count",
            requirementValue: 3,
            pointsReward: 125,
            startDate: now,
            endDate: nextWeek,
            isActive: true
          },
          {
            title: "🎄 Holiday Prep Together",
            description: "Get into the holiday spirit early! Complete a date involving holiday shopping, decorating planning, or visiting holiday markets. Bonus for early bird shoppers!",
            type: "special",
            requirementType: "complete_count",
            requirementValue: 1,
            pointsReward: 100,
            startDate: now,
            endDate: nextMonth,
            isActive: true
          },
          {
            title: "💝 Three Date November",
            description: "The ultimate cuffing season challenge! Complete at least 3 dates throughout November. Keep the romance alive as the weather gets colder!",
            type: "monthly",
            requirementType: "complete_count",
            requirementValue: 3,
            pointsReward: 250,
            startDate: now,
            endDate: nextMonth,
            isActive: true
          }
        ];

        for (const challenge of challengeData) {
          const created = await storage.createChallenge(challenge);
          createdChallenges.push(created);
        }
      }

      // Create badges if needed
      if (needBadges) {
        const badgeData = [
          {
            name: "🌟 First Date",
            description: "Your journey begins! You completed your first date on Lovebirds. Here's to many more adventures together!",
            icon: "🌟",
            requirement: "Complete your first date",
            pointsReward: 25,
            rarity: "common",
            isActive: true
          },
          {
            name: "💎 Triple Threat",
            description: "Three's the magic number! You completed 3 dates and showed that consistency builds connection.",
            icon: "💎",
            requirement: "Complete 3 total dates",
            pointsReward: 50,
            rarity: "common",
            isActive: true
          },
          {
            name: "🍂 Fall Fanatics",
            description: "Embraced the autumn vibes! You explored fall festivals, picked apples, wandered through corn mazes, or enjoyed the changing leaves together.",
            icon: "🍂",
            requirement: "Complete 3 fall-themed dates",
            pointsReward: 75,
            rarity: "rare",
            isActive: true
          },
          {
            name: "🌙 Night Owl Lovers",
            description: "The night is young! You completed 5 evening or nighttime dates. Stargazing, late dinners, or moonlit walks - romance after dark!",
            icon: "🌙",
            requirement: "Complete 5 evening dates",
            pointsReward: 75,
            rarity: "rare",
            isActive: true
          },
          {
            name: "🎄 Holiday Heroes",
            description: "Got into the holiday spirit early! You completed holiday shopping, market visits, or festive planning dates together.",
            icon: "🎄",
            requirement: "Complete 2 holiday-themed dates",
            pointsReward: 75,
            rarity: "rare",
            isActive: true
          },
          {
            name: "🍕 Foodie Couple",
            description: "Culinary adventurers unite! You tried 5 different dining experiences and expanded your palates together. From food trucks to fine dining!",
            icon: "🍕",
            requirement: "Complete 5 food-related dates",
            pointsReward: 100,
            rarity: "rare",
            isActive: true
          },
          {
            name: "🎭 Culture Connoisseurs",
            description: "Sophisticated date night experts! You attended 3 cultural activities like museums, theaters, or art galleries together.",
            icon: "🎭",
            requirement: "Complete 3 arts/culture dates",
            pointsReward: 100,
            rarity: "epic",
            isActive: true
          },
          {
            name: "💪 Weekend Warriors",
            description: "Made the weekend count! You completed 3 dates in a single weekend. Friday, Saturday, Sunday - you crushed them all!",
            icon: "💪",
            requirement: "Complete 3 dates in one weekend",
            pointsReward: 125,
            rarity: "epic",
            isActive: true
          },
          {
            name: "⚡ Date Night Legend",
            description: "The ultimate date night champion! You completed 10 dates and proved that keeping romance alive is your superpower.",
            icon: "⚡",
            requirement: "Complete 10 total dates",
            pointsReward: 150,
            rarity: "epic",
            isActive: true
          },
          {
            name: "🔥 Week Streak Master",
            description: "Consistency is key! You maintained a 4-week dating streak. Your relationship is on fire!",
            icon: "🔥",
            requirement: "Maintain a 4-week streak",
            pointsReward: 200,
            rarity: "legendary",
            isActive: true
          },
          {
            name: "🏆 Romance Royalty",
            description: "You've reached the pinnacle! Completed 25 dates and earned your crown as true Lovebirds royalty.",
            icon: "🏆",
            requirement: "Complete 25 total dates",
            pointsReward: 300,
            rarity: "legendary",
            isActive: true
          }
        ];

        for (const badge of badgeData) {
          const created = await storage.createBadge(badge);
          createdBadges.push(created);
        }
      }

      res.json({
        success: true,
        message: "Database seeded successfully!",
        stats: {
          categoriesCreated: Object.keys(createdCategories).length,
          activitiesCreated: createdActivities.length,
          tiersCreated: createdTiers.length,
          challengesCreated: createdChallenges.length,
          badgesCreated: createdBadges.length
        }
      });
    } catch (error) {
      console.error("Error seeding database:", error);
      res.status(500).json({ error: "Failed to seed database", details: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  // Business Entities (Admin only)
  app.get('/api/admin/business-entities', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const entities = await storage.getBusinessEntities();
      res.json(entities);
    } catch (error) {
      console.error("Error fetching business entities:", error);
      res.status(500).json({ error: "Failed to fetch business entities" });
    }
  });

  // Prospect Businesses (Admin only) - For tracking outreach to potential partners
  app.get('/api/admin/prospects', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { categoryId, outreachStatus } = req.query;
      const filters: any = {};
      
      if (categoryId) filters.categoryId = categoryId as string;
      if (outreachStatus) filters.outreachStatus = outreachStatus as string;
      
      const prospects = await storage.getProspectBusinesses(filters);
      res.json(prospects);
    } catch (error) {
      console.error("Error fetching prospect businesses:", error);
      res.status(500).json({ error: "Failed to fetch prospect businesses" });
    }
  });

  app.patch('/api/admin/prospects/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('📥 PATCH /api/admin/prospects/:id received');
      console.log('  Prospect ID:', req.params.id);
      console.log('  Request body:', JSON.stringify(req.body));
      
      // Validate request body with partial schema
      const updateSchema = insertProspectBusinessSchema.partial();
      console.log('  Validating with schema...');
      const validatedData = updateSchema.parse(req.body);
      console.log('  ✅ Validation passed:', JSON.stringify(validatedData));
      
      // Defensive check for extremely long URLs
      if (validatedData.imageUrl && validatedData.imageUrl.length > 3000) {
        console.warn('  ⚠️ Image URL exceeds 3000 characters:', validatedData.imageUrl.length);
        return res.status(422).json({ 
          error: "Image URL too long", 
          details: `URL length: ${validatedData.imageUrl.length} characters (max: 3000)` 
        });
      }
      
      const updated = await storage.updateProspectBusiness(req.params.id, validatedData);
      if (!updated) {
        console.log('  ❌ Prospect not found');
        return res.status(404).json({ error: "Prospect business not found" });
      }
      console.log('  ✅ Prospect updated successfully');
      res.json(updated);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error('  ❌ Zod validation error:', JSON.stringify(error.errors, null, 2));
        // Surface detailed validation errors to frontend
        const errorMessage = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
        return res.status(400).json({ 
          error: `Validation failed: ${errorMessage}`, 
          details: error.errors 
        });
      }
      console.error("  ❌ Error updating prospect business:", error);
      res.status(500).json({ error: "Failed to update prospect business" });
    }
  });

  // Batch fix prospect photos from Google Places API
  app.post('/api/admin/prospects/batch-fix-photos', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('🔧 Starting batch photo fix for prospects...');
      
      // Check for API key first
      if (!process.env.GOOGLE_PLACES_API_KEY) {
        return res.status(500).json({ error: "Google Places API key not configured" });
      }
      
      // Set request timeout to 5 minutes for long operations
      req.setTimeout(300000);
      
      // Get all prospects
      const allProspects = await storage.getProspectBusinesses({});
      console.log(`  Found ${allProspects.length} total prospects`);
      
      // Filter prospects that need photo updates (no image or want to refresh)
      const prospectsToFix = allProspects.filter(p => 
        p.businessName && p.address && (!p.imageUrl || req.body.forceRefresh)
      );
      console.log(`  ${prospectsToFix.length} prospects need photo updates`);
      
      const results = {
        total: prospectsToFix.length,
        success: 0,
        failed: 0,
        skipped: 0,
        errors: [] as Array<{ id: string; name: string; error: string }>
      };
      
      let consecutiveErrors = 0;
      const MAX_CONSECUTIVE_ERRORS = 5;
      
      // Process each prospect
      for (const prospect of prospectsToFix) {
        try {
          console.log(`  Processing: ${prospect.businessName}`);
          
          // Fetch photos from Google Places
          const photos = await getBusinessPhotos(prospect.businessName, prospect.address || '');
          
          if (photos && photos.length > 0) {
            // Use first photo only if different from current
            const photoUrl = photos[0];
            if (photoUrl !== prospect.imageUrl) {
              console.log(`    ✅ Found new photo (${photoUrl.length} chars)`);
              await storage.updateProspectBusiness(prospect.id, { imageUrl: photoUrl });
              results.success++;
            } else {
              console.log(`    ℹ️ Photo unchanged`);
              results.skipped++;
            }
            consecutiveErrors = 0; // Reset error counter on success
          } else {
            console.log(`    ⚠️ No photos found`);
            results.skipped++;
          }
          
          // Rate limiting: 300ms between requests (meets Google's 10 QPS limit)
          await new Promise(resolve => setTimeout(resolve, 300));
          
        } catch (error: any) {
          console.error(`    ❌ Error: ${error.message}`);
          results.failed++;
          consecutiveErrors++;
          
          // Only store first 20 errors to prevent memory issues
          if (results.errors.length < 20) {
            results.errors.push({
              id: prospect.id,
              name: prospect.businessName,
              error: error.message
            });
          }
          
          // Abort if too many consecutive errors (likely API issue)
          if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
            console.error(`  🛑 Aborting: ${MAX_CONSECUTIVE_ERRORS} consecutive errors`);
            results.errors.push({
              id: 'system',
              name: 'Batch operation aborted',
              error: `Too many consecutive failures (${MAX_CONSECUTIVE_ERRORS})`
            });
            break;
          }
        }
      }
      
      console.log('🎉 Batch photo fix complete:', results);
      res.json(results);
      
    } catch (error) {
      console.error("Error in batch photo fix:", error);
      res.status(500).json({ error: "Failed to run batch photo fix" });
    }
  });

  app.get('/api/admin/prospects/:id/activities', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const activities = await storage.getProspectActivities(req.params.id);
      res.json(activities);
    } catch (error) {
      console.error("Error fetching prospect activities:", error);
      res.status(500).json({ error: "Failed to fetch prospect activities" });
    }
  });

  // Claim Your Business - Public Routes
  app.get('/api/claim-business/prospects', async (req, res) => {
    try {
      const { categoryId, search } = req.query;
      const filters: any = {};
      
      if (categoryId) filters.categoryId = categoryId as string;
      if (search) filters.search = search as string;
      
      const prospects = await storage.getClaimableProspects(filters);
      
      // Don't expose claim tokens or notes in public API
      const publicProspects = prospects.map(p => ({
        id: p.id,
        businessName: p.businessName,
        categoryId: p.categoryId,
        address: p.address,
        category: p.category,
        claimStatus: p.claimStatus,
      }));
      
      res.json(publicProspects);
    } catch (error) {
      console.error("Error fetching claimable prospects:", error);
      res.status(500).json({ error: "Failed to fetch claimable prospects" });
    }
  });

  app.post('/api/claim-business/initiate', async (req: any, res) => {
    try {
      const { prospectId, email } = req.body;

      if (!prospectId || !email) {
        return res.status(400).json({ error: "Prospect ID and email are required" });
      }

      // Get prospect details
      const prospect = await storage.getProspectBusiness(prospectId);
      if (!prospect) {
        return res.status(404).json({ error: "Prospect business not found" });
      }

      // Verify email domain matches business website domain (strict domain verification)
      const claimEmailDomain = email.split('@')[1]?.toLowerCase();
      
      // Extract apex/root domain from website URL using tldts
      let prospectDomain: string | null = null;
      if (prospect.website) {
        try {
          const { getDomain } = await import('tldts');
          // getDomain extracts the registrable domain (e.g., "example.co.uk" from "www.shop.example.co.uk")
          prospectDomain = getDomain(prospect.website);
        } catch {
          // Invalid URL or tldts error, skip domain validation
        }
      }

      // Exact domain match - prevents subdomain spoofing
      if (!prospectDomain || !claimEmailDomain || prospectDomain !== claimEmailDomain) {
        return res.status(403).json({ 
          error: "Email domain must exactly match business email domain",
          expectedDomain: prospectDomain 
        });
      }

      // Generate claim token
      const claimToken = Math.random().toString(36).substring(2) + Date.now().toString(36);

      // Update prospect with claim info (userId will be null for unauthenticated claims)
      await storage.initiateProspectClaim(prospectId, null, claimToken);

      // Send verification email
      if (resend) {
        // Use PUBLIC_BASE_URL for production custom domain, fall back to REPLIT_DOMAINS for dev
        const baseUrl = process.env.PUBLIC_BASE_URL || process.env.REPLIT_DOMAINS || 'http://localhost:5000';
        const verificationUrl = `${baseUrl}/claim-business/verify?token=${claimToken}`;
        
        await resend.emails.send({
          from: 'Lovebirds <noreply@lovebirds.agency>',
          to: email,
          subject: 'Verify Your Business Claim - Lovebirds',
          html: `
            <h2>Verify Your Business Claim</h2>
            <p>You've initiated a claim for <strong>${prospect.businessName}</strong> on Lovebirds.</p>
            <p>Click the link below to verify and complete your claim:</p>
            <p><a href="${verificationUrl}" style="display: inline-block; padding: 12px 24px; background-color: #e91e63; color: white; text-decoration: none; border-radius: 6px;">Verify Claim</a></p>
            <p>Or copy and paste this link: ${verificationUrl}</p>
            <p>This link will expire in 24 hours.</p>
            <p>If you didn't initiate this claim, please ignore this email.</p>
          `,
        });
      }

      res.json({ 
        success: true, 
        message: "Verification email sent. Please check your inbox.",
        prospectName: prospect.businessName
      });
    } catch (error) {
      console.error("Error initiating claim:", error);
      res.status(500).json({ error: "Failed to initiate claim" });
    }
  });

  app.post('/api/claim-business/verify', async (req, res) => {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: "Verification token is required" });
      }

      // Verify the claim token
      const prospect = await storage.verifyProspectClaim(token);

      if (!prospect) {
        return res.status(400).json({ error: "Invalid or expired verification token" });
      }

      if (!prospect.claimedByUserId) {
        return res.status(400).json({ error: "No user associated with this claim" });
      }

      // Convert prospect to partner: create business entity, link activities
      console.log(`[CLAIM] Converting prospect ${prospect.id} to partner for user ${prospect.claimedByUserId}`);
      const conversion = await storage.convertProspectToPartner(prospect.id, prospect.claimedByUserId);
      console.log(`[CLAIM] ✅ Created business entity ${conversion.businessEntity.id}, updated ${conversion.updatedActivities} activities`);

      // Add audit note
      const note = `${prospect.notes || ''}\n\n[${new Date().toISOString()}] Business claimed and verified by user ${prospect.claimedByUserId}.\nBusiness Entity ID: ${conversion.businessEntity.id}\nActivities Converted: ${conversion.updatedActivities}`;
      await storage.updateProspectBusiness(prospect.id, { notes: note });

      res.json({ 
        success: true, 
        prospectId: prospect.id,
        businessEntityId: conversion.businessEntity.id,
        activitiesConverted: conversion.updatedActivities,
        message: "Claim verified! Redirecting to partner dashboard..." 
      });
    } catch (error) {
      console.error("Error verifying claim:", error);
      res.status(500).json({ error: "Failed to verify claim" });
    }
  });

  app.get('/api/claim-business/check/:token', async (req, res) => {
    try {
      const prospect = await storage.getProspectByClaimToken(req.params.token);

      if (!prospect) {
        return res.status(404).json({ error: "Token not found" });
      }

      res.json({
        businessName: prospect.businessName,
        claimStatus: prospect.claimStatus,
        claimInitiatedAt: prospect.claimInitiatedAt,
      });
    } catch (error) {
      console.error("Error checking claim token:", error);
      res.status(500).json({ error: "Failed to check claim status" });
    }
  });

  // POS Integration - Partner Promo Codes (Admin only)
  app.get('/api/admin/promo-codes', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { businessEntityId } = req.query;
      
      if (businessEntityId) {
        const codes = await storage.getPromoCodesByBusinessId(businessEntityId as string);
        res.json(codes);
      } else {
        res.status(400).json({ error: "businessEntityId is required" });
      }
    } catch (error) {
      console.error("Error fetching promo codes:", error);
      res.status(500).json({ error: "Failed to fetch promo codes" });
    }
  });

  app.post('/api/admin/promo-codes', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { businessEntityId, revenueSharePercent, customCode } = req.body;
      
      if (!businessEntityId || !revenueSharePercent) {
        return res.status(400).json({ error: "businessEntityId and revenueSharePercent are required" });
      }

      const business = await storage.getBusinessEntity(businessEntityId);
      if (!business) {
        return res.status(404).json({ error: "Business entity not found" });
      }

      const { generatePromoCode } = await import('./utils/promoCodeGenerator');
      const code = customCode || generatePromoCode(business.businessName);
      
      const existingCode = await storage.getPromoCodeByCode(code);
      if (existingCode) {
        return res.status(400).json({ error: "Promo code already exists" });
      }

      const promoCode = await storage.createPromoCode({
        businessEntityId,
        code,
        revenueSharePercent,
        isActive: true,
      });

      res.json(promoCode);
    } catch (error) {
      console.error("Error creating promo code:", error);
      res.status(500).json({ error: "Failed to create promo code" });
    }
  });

  app.patch('/api/admin/promo-codes/:id/deactivate', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const updated = await storage.deactivatePromoCode(id);
      
      if (!updated) {
        return res.status(404).json({ error: "Promo code not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error deactivating promo code:", error);
      res.status(500).json({ error: "Failed to deactivate promo code" });
    }
  });

  // POS Integration - Partner Transactions (Admin only)
  app.get('/api/admin/transactions', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { businessEntityId } = req.query;
      
      if (businessEntityId) {
        const transactions = await storage.getTransactionsByBusinessId(businessEntityId as string);
        res.json(transactions);
      } else {
        const allTransactions = await storage.getAllTransactions();
        res.json(allTransactions);
      }
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ error: "Failed to fetch transactions" });
    }
  });

  app.get('/api/admin/business-revenue/:id', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const stats = await storage.getBusinessRevenueStats(id);
      
      if (!stats) {
        return res.status(404).json({ error: "Business entity not found" });
      }

      res.json(stats);
    } catch (error) {
      console.error("Error fetching business revenue stats:", error);
      res.status(500).json({ error: "Failed to fetch business revenue stats" });
    }
  });

  // Square Webhook Endpoint (Public - requires signature verification)
  app.post('/api/webhooks/square', express.raw({ type: 'application/json' }), async (req, res) => {
    try {
      const signature = req.headers['x-square-hmacsha256-signature'] as string;
      const webhookUrl = req.headers['x-square-notification-url'] as string;
      
      if (!signature) {
        console.error("Missing Square signature header");
        return res.status(401).json({ error: "Missing signature" });
      }

      const rawBody = req.body.toString('utf8');
      const event = JSON.parse(rawBody);
      
      const eventId = event.event_id;
      const eventType = event.type;

      const alreadyProcessed = await storage.isWebhookEventProcessed(eventId);
      if (alreadyProcessed) {
        console.log(`Webhook event ${eventId} already processed, skipping`);
        return res.json({ received: true, message: "Event already processed" });
      }

      await storage.createWebhookEvent({
        eventId,
        eventType,
        posSystem: 'square',
        payload: event,
        processed: false,
      });

      if (eventType === 'payment.updated' && event.data?.object?.payment) {
        const payment = event.data.object.payment;
        const orderId = payment.order_id;
        const paymentId = payment.id;
        const amount = payment.amount_money?.amount || 0;
        const currency = payment.amount_money?.currency || 'USD';
        const status = payment.status;

        const note = payment.note || '';
        const promoCodeMatch = note.match(/LB-[A-Z0-9]+-[A-Z0-9]+/);
        
        if (promoCodeMatch && status === 'COMPLETED') {
          const promoCodeString = promoCodeMatch[0];
          const promoCode = await storage.getPromoCodeByCode(promoCodeString);
          
          if (promoCode && promoCode.isActive) {
            const { calculateRevenueShare } = await import('./utils/promoCodeGenerator');
            const revenueShareAmount = calculateRevenueShare(amount, promoCode.revenueSharePercent);
            
            await storage.createTransaction({
              businessEntityId: promoCode.businessEntityId,
              promoCodeId: promoCode.id,
              externalTransactionId: paymentId,
              externalOrderId: orderId,
              amount,
              currency,
              revenueShareAmount,
              paymentStatus: 'completed',
              posSystem: 'square',
              metadata: { payment },
              transactionDate: new Date(payment.created_at),
            });

            await storage.markWebhookEventProcessed(eventId, true);
            
            console.log(`Processed Square payment ${paymentId} for promo code ${promoCodeString}`);
          } else {
            console.log(`Promo code ${promoCodeString} not found or inactive`);
          }
        }
      }

      res.json({ received: true });
    } catch (error) {
      console.error("Error processing Square webhook:", error);
      
      if (req.body) {
        try {
          const rawBody = req.body.toString('utf8');
          const event = JSON.parse(rawBody);
          await storage.markWebhookEventProcessed(
            event.event_id, 
            false, 
            error instanceof Error ? error.message : 'Unknown error'
          );
        } catch (e) {
        }
      }
      
      res.status(500).json({ error: "Failed to process webhook" });
    }
  });

  // ==================== GAMIFICATION & ENGAGEMENT ROUTES ====================

  // Completed Dates routes
  app.get('/api/completed-dates', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const completedDates = await storage.getCompletedDatesByUserId(userId);
      res.json(completedDates);
    } catch (error) {
      console.error("Error fetching completed dates:", error);
      res.status(500).json({ message: "Failed to fetch completed dates" });
    }
  });

  app.post('/api/completed-dates', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const completedDate = await storage.createCompletedDate({
        ...req.body,
        userId,
      });

      // Award points for completing a date
      await storage.getOrCreateUserPoints(userId);
      await storage.addPoints(userId, 50, 'date_completed', completedDate.id);

      // Update streak
      const streak = await storage.getOrCreateStreak(userId);
      const newStreak = (streak.currentStreak || 0) + 1;
      await storage.updateStreak(userId, newStreak, Math.max(newStreak, streak.longestStreak));

      res.json(completedDate);
    } catch (error) {
      console.error("Error creating completed date:", error);
      res.status(500).json({ message: "Failed to create completed date" });
    }
  });

  app.delete('/api/completed-dates/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteCompletedDate(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting completed date:", error);
      res.status(500).json({ message: "Failed to delete completed date" });
    }
  });

  // Points routes
  app.get('/api/points', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const points = await storage.getOrCreateUserPoints(userId);
      res.json(points);
    } catch (error) {
      console.error("Error fetching points:", error);
      res.status(500).json({ message: "Failed to fetch points" });
    }
  });

  app.get('/api/points/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getPointsTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching points transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Streaks routes
  app.get('/api/streaks', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const streak = await storage.getOrCreateStreak(userId);
      res.json(streak);
    } catch (error) {
      console.error("Error fetching streak:", error);
      res.status(500).json({ message: "Failed to fetch streak" });
    }
  });

  // Challenges routes
  app.get('/api/challenges', isAuthenticated, async (req, res) => {
    try {
      const challenges = await storage.getActiveChallenges();
      res.json(challenges);
    } catch (error) {
      console.error("Error fetching challenges:", error);
      res.status(500).json({ message: "Failed to fetch challenges" });
    }
  });

  app.get('/api/challenges/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userChallenges = await storage.getUserChallenges(userId);
      res.json(userChallenges);
    } catch (error) {
      console.error("Error fetching user challenges:", error);
      res.status(500).json({ message: "Failed to fetch user challenges" });
    }
  });

  app.post('/api/challenges/:id/join', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const challengeId = req.params.id;

      const existing = await storage.getUserChallenge(userId, challengeId);
      if (existing) {
        return res.status(400).json({ message: "Already joined this challenge" });
      }

      const userChallenge = await storage.createUserChallenge({
        userId,
        challengeId,
        progress: 0,
        isCompleted: false,
      });

      res.json(userChallenge);
    } catch (error) {
      console.error("Error joining challenge:", error);
      res.status(500).json({ message: "Failed to join challenge" });
    }
  });

  // Admin: Challenge management
  app.post('/api/admin/challenges', isAdmin, async (req, res) => {
    try {
      const challenge = await storage.createChallenge(req.body);
      res.json(challenge);
    } catch (error) {
      console.error("Error creating challenge:", error);
      res.status(500).json({ message: "Failed to create challenge" });
    }
  });

  app.get('/api/admin/challenges', isAdmin, async (req, res) => {
    try {
      const challenges = await storage.getChallenges();
      res.json(challenges);
    } catch (error) {
      console.error("Error fetching all challenges:", error);
      res.status(500).json({ message: "Failed to fetch challenges" });
    }
  });

  app.delete('/api/admin/challenges/:id', isAdmin, async (req, res) => {
    try {
      await storage.deleteChallenge(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting challenge:", error);
      res.status(500).json({ message: "Failed to delete challenge" });
    }
  });

  // Badges routes
  app.get('/api/badges', async (req, res) => {
    try {
      const badges = await storage.getBadges();
      res.json(badges);
    } catch (error) {
      console.error("Error fetching badges:", error);
      res.status(500).json({ message: "Failed to fetch badges" });
    }
  });

  app.get('/api/badges/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const userBadges = await storage.getUserBadges(userId);
      res.json(userBadges);
    } catch (error) {
      console.error("Error fetching user badges:", error);
      res.status(500).json({ message: "Failed to fetch user badges" });
    }
  });

  // Admin: Badge management
  app.post('/api/admin/badges', isAdmin, async (req, res) => {
    try {
      const badge = await storage.createBadge(req.body);
      res.json(badge);
    } catch (error) {
      console.error("Error creating badge:", error);
      res.status(500).json({ message: "Failed to create badge" });
    }
  });

  app.delete('/api/admin/badges/:id', isAdmin, async (req, res) => {
    try {
      await storage.deleteBadge(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting badge:", error);
      res.status(500).json({ message: "Failed to delete badge" });
    }
  });

  // ==================== ITINERARY ROUTES ====================

  app.get('/api/itineraries', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const itineraries = await storage.getItineraries(userId);
      res.json(itineraries);
    } catch (error) {
      console.error("Error fetching itineraries:", error);
      res.status(500).json({ message: "Failed to fetch itineraries" });
    }
  });

  app.get('/api/itineraries/public', async (req, res) => {
    try {
      const itineraries = await storage.getPublicItineraries();
      res.json(itineraries);
    } catch (error) {
      console.error("Error fetching public itineraries:", error);
      res.status(500).json({ message: "Failed to fetch itineraries" });
    }
  });

  app.get('/api/itineraries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const itinerary = await storage.getItinerary(req.params.id);
      console.log('GET /api/itineraries/:id - Requested ID:', req.params.id);
      console.log('GET /api/itineraries/:id - Found itinerary:', itinerary ? {id: itinerary.id, title: itinerary.title, userId: itinerary.userId, isPublic: itinerary.isPublic} : 'null');
      
      if (!itinerary) {
        return res.status(404).json({ message: "Itinerary not found" });
      }

      const userId = req.user.claims.sub;
      console.log('GET /api/itineraries/:id - User ID:', userId, 'Allowed:', itinerary.userId === userId || itinerary.isPublic);
      
      if (itinerary.userId !== userId && !itinerary.isPublic) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(itinerary);
    } catch (error) {
      console.error("Error fetching itinerary:", error);
      res.status(500).json({ message: "Failed to fetch itinerary" });
    }
  });

  app.post('/api/itineraries', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const itinerary = await storage.createItinerary({
        ...req.body,
        userId,
      });
      res.json(itinerary);
    } catch (error) {
      console.error("Error creating itinerary:", error);
      res.status(500).json({ message: "Failed to create itinerary" });
    }
  });

  app.put('/api/itineraries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getItinerary(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const itinerary = await storage.updateItinerary(req.params.id, req.body);
      res.json(itinerary);
    } catch (error) {
      console.error("Error updating itinerary:", error);
      res.status(500).json({ message: "Failed to update itinerary" });
    }
  });

  app.delete('/api/itineraries/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const existing = await storage.getItinerary(req.params.id);
      if (!existing || existing.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      await storage.deleteItinerary(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting itinerary:", error);
      res.status(500).json({ message: "Failed to delete itinerary" });
    }
  });

  // Itinerary Stops
  app.get('/api/itineraries/:itineraryId/stops', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const itinerary = await storage.getItinerary(req.params.itineraryId);
      if (!itinerary) {
        return res.status(404).json({ message: "Itinerary not found" });
      }
      if (itinerary.userId !== userId && !itinerary.isPublic) {
        return res.status(403).json({ message: "Access denied" });
      }

      const stops = Array.isArray(itinerary.stops) ? itinerary.stops : [];
      res.json(stops);
    } catch (error) {
      console.error("Error fetching itinerary stops:", error);
      res.status(500).json({ message: "Failed to fetch stops" });
    }
  });

  app.post('/api/itineraries/:itineraryId/stops', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const itinerary = await storage.getItinerary(req.params.itineraryId);
      if (!itinerary || itinerary.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const stop = await storage.createItineraryStop({
        ...req.body,
        itineraryId: req.params.itineraryId,
      });
      res.json(stop);
    } catch (error) {
      console.error("Error creating itinerary stop:", error);
      res.status(500).json({ message: "Failed to create stop" });
    }
  });

  app.delete('/api/itinerary-stops/:id', isAuthenticated, async (req, res) => {
    try {
      await storage.deleteItineraryStop(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting itinerary stop:", error);
      res.status(500).json({ message: "Failed to delete stop" });
    }
  });

  // ==================== SUBSCRIPTION ROUTES ====================

  app.get('/api/subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      let subscription = await storage.getSubscription(userId);
      
      if (!subscription) {
        subscription = await storage.createSubscription({
          userId,
          tier: 'free',
          status: 'active',
        });
      }

      res.json(subscription);
    } catch (error) {
      console.error("Error fetching subscription:", error);
      res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.post('/api/subscription/upgrade', isAuthenticated, async (req: any, res) => {
    try {
      if (!stripe) {
        return res.status(503).json({ message: "Payment processing unavailable" });
      }

      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);

      if (!user?.email) {
        return res.status(400).json({ message: "User email required" });
      }

      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId },
      });

      const session = await stripe.checkout.sessions.create({
        customer: customer.id,
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Lovebirds Premium',
              description: 'Unlimited date ideas, mystery dates, and exclusive features',
            },
            unit_amount: 999, // $9.99
            recurring: {
              interval: 'month',
            },
          },
          quantity: 1,
        }],
        mode: 'subscription',
        success_url: `${req.headers.origin || 'http://localhost:5000'}?success=true`,
        cancel_url: `${req.headers.origin || 'http://localhost:5000'}?canceled=true`,
      });

      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  // ==================== REFERRAL ROUTES ====================

  app.get('/api/referrals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const referrals = await storage.getReferralsByReferrerId(userId);
      res.json(referrals);
    } catch (error) {
      console.error("Error fetching referrals:", error);
      res.status(500).json({ message: "Failed to fetch referrals" });
    }
  });

  app.post('/api/referrals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const code = `LOVE-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      const referral = await storage.createReferral({
        referrerId: userId,
        referralCode: code,
        referredEmail: req.body.email,
      });

      res.json(referral);
    } catch (error) {
      console.error("Error creating referral:", error);
      res.status(500).json({ message: "Failed to create referral" });
    }
  });

  // ==================== MYSTERY DATE ROUTES ====================

  app.get('/api/mystery-dates', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const mysteryDates = await storage.getMysteryDatesByUserId(userId);
      console.log(`[Mystery Dates GET] Found ${mysteryDates.length} mystery dates for user ${userId}`);
      
      const datesWithItineraries = await Promise.all(
        mysteryDates.map(async (md) => {
          if (md.itineraryId) {
            const itinerary = await storage.getItinerary(md.itineraryId);
            console.log(`[Mystery Dates GET] Loaded itinerary ${md.itineraryId}:`, {
              title: itinerary?.title,
              stops: itinerary?.stops?.length || 0,
              stopDetails: itinerary?.stops?.map(s => ({ id: s.id, activityId: s.activityId, hasActivity: !!s.activity }))
            });
            return { ...md, itinerary };
          }
          return md;
        })
      );
      
      res.json(datesWithItineraries);
    } catch (error) {
      console.error("Error fetching mystery dates:", error);
      res.status(500).json({ message: "Failed to fetch mystery dates" });
    }
  });

  app.post('/api/mystery-dates', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const isPremium = await storage.isUserPremium(userId);
      if (!isPremium) {
        return res.status(403).json({ message: "Premium subscription required" });
      }

      const mysteryDate = await storage.createMysteryDate({
        userId,
        priceRange: req.body.priceRange,
        vibe: req.body.vibe,
        revealDate: req.body.revealDate,
        isRevealed: false,
      });

      res.json(mysteryDate);
    } catch (error) {
      console.error("Error creating mystery date:", error);
      res.status(500).json({ message: "Failed to create mystery date" });
    }
  });

  app.get('/api/mystery-dates/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const mysteryDate = await storage.getMysteryDate(req.params.id);
      
      if (!mysteryDate || mysteryDate.userId !== userId) {
        return res.status(404).json({ message: "Mystery date not found" });
      }

      if (mysteryDate.itineraryId) {
        const itinerary = await storage.getItinerary(mysteryDate.itineraryId);
        return res.json({ ...mysteryDate, itinerary });
      }

      res.json(mysteryDate);
    } catch (error) {
      console.error("Error fetching mystery date:", error);
      res.status(500).json({ message: "Failed to fetch mystery date" });
    }
  });

  app.delete('/api/mystery-dates/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteMysteryDate(req.params.id, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting mystery date:", error);
      const message = error instanceof Error ? error.message : "Failed to delete mystery date";
      const status = message.includes("Not authorized") ? 403 : 
                     message.includes("not found") ? 404 : 500;
      res.status(status).json({ message });
    }
  });

  function filterActivitiesByPreferences(
    activities: any[],
    priceRange: string,
    vibe?: string | null
  ): any[] {
    let filtered = [...activities];
    
    const priceMap: Record<string, number> = {
      '$20 or less': 2000,
      '$50 or less': 5000,
      '$100 or less': 10000,
      '$100+': Infinity,
    };
    
    const maxPrice = priceMap[priceRange] || 10000;
    
    filtered = filtered.filter(a => {
      const activityPrice = a.price || 0;
      return maxPrice === Infinity ? activityPrice > 10000 : activityPrice <= maxPrice;
    });
    
    console.log(`After price filter (${priceRange}): ${filtered.length} activities`);
    
    if (vibe && filtered.length > 0) {
      const vibeFiltered = filtered.filter(a => {
        const tags = a.tags || [];
        const categoryName = a.category?.name?.toLowerCase() || '';
        const vibeLower = vibe.toLowerCase();
        
        return tags.some((t: string) => t.toLowerCase().includes(vibeLower)) ||
               categoryName.includes(vibeLower);
      });
      
      if (vibeFiltered.length >= 12) {
        filtered = vibeFiltered;
        console.log(`After vibe filter (${vibe}): ${filtered.length} activities`);
      } else {
        console.log(`Vibe filter too restrictive (${vibeFiltered.length}), keeping price filter only`);
      }
    }
    
    if (filtered.length < 12 && vibe) {
      console.log(`Relaxing budget filter, only ${filtered.length} activities found`);
      filtered = activities.filter(a => {
        const tags = a.tags || [];
        const categoryName = a.category?.name?.toLowerCase() || '';
        const vibeLower = vibe.toLowerCase();
        return tags.some((t: string) => t.toLowerCase().includes(vibeLower)) ||
               categoryName.includes(vibeLower);
      });
      
      if (filtered.length < 12) {
        console.log(`Still insufficient, using all activities: ${activities.length}`);
        filtered = activities;
      }
    }
    
    return filtered;
  }

  app.post('/api/mystery-dates/:id/reveal', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const mysteryDate = await storage.getMysteryDate(req.params.id);
      
      if (!mysteryDate || mysteryDate.userId !== userId) {
        return res.status(404).json({ message: "Mystery date not found" });
      }

      if (mysteryDate.itineraryId) {
        const itinerary = await storage.getItinerary(mysteryDate.itineraryId);
        return res.json({ ...mysteryDate, itinerary });
      }

      console.log('Generating AI itinerary for mystery date:', mysteryDate.id);
      
      const allActivities = await storage.getActivities();
      const filtered = filterActivitiesByPreferences(
        allActivities,
        mysteryDate.priceRange,
        mysteryDate.vibe
      );
      
      if (filtered.length < 3) {
        return res.status(422).json({ message: 'Not enough suitable activities available. We need at least 3 activities that match your budget and vibe preferences. Try adjusting your criteria or check back later when we have more activities.' });
      }
      
      const seedFromId = mysteryDate.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      
      const hashActivity = (activityId: string, seed: number): number => {
        const combined = activityId + seed.toString();
        let hash = 0;
        for (let i = 0; i < combined.length; i++) {
          hash = ((hash << 5) - hash) + combined.charCodeAt(i);
          hash = hash & hash;
        }
        return Math.abs(hash);
      };
      
      const sortedByHash = [...filtered]
        .map(activity => ({ activity, sortKey: hashActivity(activity.id, seedFromId) }))
        .sort((a, b) => a.sortKey - b.sortKey)
        .map(item => item.activity);
      
      const candidateActivities = sortedByHash.slice(0, 15);
      console.log(`Selected ${candidateActivities.length} deterministic candidates for AI (seed: ${seedFromId})`);

      let aiPlan: { title: string; description: string; stops?: any[] };
      let validStops: any[] = [];
      let usedFallback = false;
      
      try {
        aiPlan = await aiService.generateMysteryDateItinerary(
          { priceRange: mysteryDate.priceRange, vibe: mysteryDate.vibe || 'romantic' },
          candidateActivities
        );
        
        console.log('AI generated itinerary:', aiPlan.title);

        const validActivityIds = new Set(candidateActivities.map(a => a.id));
        validStops = (aiPlan.stops || []).filter(stop => validActivityIds.has(stop.activityId));
        
        console.log(`AI suggested ${aiPlan.stops?.length || 0} stops, ${validStops.length} are valid`);
        
        if (validStops.length < 3) {
          console.warn('AI returned fewer than 3 valid stops, using fallback');
          usedFallback = true;
        }
      } catch (aiError) {
        console.error('AI generation failed, using deterministic fallback:', aiError);
        usedFallback = true;
      }

      if (usedFallback || validStops.length < 3) {
        console.log(`[Mystery Reveal] Using deterministic fallback (AI failed or returned ${validStops.length} valid stops)`);
        const numStops = Math.min(5, Math.max(3, candidateActivities.length));
        
        aiPlan = {
          title: `${mysteryDate.vibe ? mysteryDate.vibe.charAt(0).toUpperCase() + mysteryDate.vibe.slice(1) : 'Romantic'} Evening Experience`,
          description: `A thoughtfully curated date experience with ${numStops} special stops, perfectly suited for ${mysteryDate.vibe || 'a romantic evening'}.`,
        };
        
        validStops = candidateActivities.slice(0, numStops).map((activity, index) => ({
          activityId: activity.id,
          notes: `Stop ${index + 1} of your ${mysteryDate.vibe || 'romantic'} adventure`,
          sortOrder: index,
        }));
        
        console.log(`[Mystery Reveal] Fallback created ${validStops.length} deterministic stops from ${candidateActivities.length} candidates (seed: ${seedFromId})`);
      }

      if (!validStops || validStops.length < 3) {
        console.error(`[Mystery Reveal] CRITICAL: Still insufficient valid stops after fallback: ${validStops?.length || 0}`);
        return res.status(409).json({ 
          message: 'Unable to generate a mystery date itinerary. We need at least 3 activities that match your criteria. Try adjusting your budget or vibe preferences.' 
        });
      }

      console.log(`[Mystery Reveal] About to create itinerary with ${validStops.length} stops`);

      const result = await storage.db.transaction(async (tx) => {
        const itinerary = await storage.createItineraryInTransaction(tx, {
          userId,
          title: aiPlan.title || 'Surprise Date Adventure',
          description: aiPlan.description || 'A romantic date planned just for you!',
        });
        console.log(`[Mystery Reveal] Created itinerary ${itinerary.id} with title "${itinerary.title}"`);

        const stopsToCreate = validStops.map((stop, index) => ({
          itineraryId: itinerary.id,
          activityId: stop.activityId,
          notes: stop.notes || undefined,
          sortOrder: stop.sortOrder !== undefined ? stop.sortOrder : index,
        }));
        console.log(`[Mystery Reveal] Creating ${stopsToCreate.length} stops:`, stopsToCreate.map((s, i) => ({ activityId: s.activityId, sortOrder: s.sortOrder })));
        
        await storage.createItineraryStopsBatch(tx, stopsToCreate);

        const fullItinerary = await storage.getItineraryInTransaction(tx, itinerary.id);
        console.log(`[Mystery Reveal] Loaded itinerary with ${fullItinerary?.stops?.length || 0} stops after batch insert`);

        if (!fullItinerary || !fullItinerary.stops || fullItinerary.stops.length !== stopsToCreate.length) {
          throw new Error(`Stop insertion failed: expected ${stopsToCreate.length} stops but got ${fullItinerary?.stops?.length || 0}`);
        }

        const updatedMysteryDate = await storage.updateMysteryDateItineraryInTransaction(
          tx,
          mysteryDate.id,
          itinerary.id
        );
        console.log(`[Mystery Reveal] Updated mystery date ${mysteryDate.id} with itinerary ${itinerary.id}`);

        return { ...updatedMysteryDate, itinerary: fullItinerary };
      });

      console.log(`[Mystery Reveal] Transaction complete. Result itinerary has ${result.itinerary?.stops?.length || 0} stops`);
      res.json(result);
    } catch (error) {
      console.error("Error revealing mystery date:", error);
      res.status(500).json({ message: "Failed to reveal mystery date" });
    }
  });

  // ==================== NOTIFICATION ROUTES ====================

  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const notifications = await storage.getNotificationsByUserId(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.get('/api/notifications/unread', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const notifications = await storage.getUnreadNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post('/api/notifications/:id/read', isAuthenticated, async (req, res) => {
    try {
      const notification = await storage.markNotificationAsRead(req.params.id);
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark as read" });
    }
  });

  app.post('/api/notifications/read-all', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.markAllNotificationsAsRead(userId);
      res.status(204).send();
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to mark all as read" });
    }
  });

  // ==================== ANALYTICS ROUTES (ADMIN) ====================

  app.get('/api/admin/analytics', isAdmin, async (req, res) => {
    try {
      // Get comprehensive analytics
      const users = await storage.getAllUsersWithStats();
      const completedDatesCount = users.reduce((sum, user) => sum + user.favoritesCount, 0);
      
      res.json({
        totalUsers: users.length,
        totalActivities: (await storage.getActivities()).length,
        totalCompletedDates: completedDatesCount,
        totalFavorites: users.reduce((sum, user) => sum + user.favoritesCount, 0),
        totalReviews: users.reduce((sum, user) => sum + user.reviewsCount, 0),
      });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // ==================== AI ROUTES ====================

  // AI Chatbot for users (date planning assistant with activity search)
  app.post('/api/ai/chat', isAuthenticated, async (req, res) => {
    try {
      const { message } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      const activities = await storage.getActivities();
      const result = await aiService.chatbotAssistant(message, activities);
      
      const recommendedActivities = result.recommendedActivityIds && result.recommendedActivityIds.length > 0
        ? activities
            .filter(a => result.recommendedActivityIds?.includes(a.id))
            .slice(0, 3)
        : [];

      res.json({ 
        response: result.response,
        recommendedActivities
      });
    } catch (error) {
      console.error("AI chat error:", error);
      res.status(500).json({ error: 'Failed to generate response' });
    }
  });

  // AI Content Moderation for admin (review user suggestions)
  app.post('/api/admin/ai/moderate', isAdmin, async (req, res) => {
    try {
      const { content } = req.body;
      
      if (!content) {
        return res.status(400).json({ error: 'Content is required' });
      }

      const result = await aiService.moderateContent(content);
      res.json(result);
    } catch (error) {
      console.error("AI moderation error:", error);
      res.status(503).json({ 
        error: 'Content moderation service unavailable', 
        message: 'AI moderation failed. Please review this content manually.' 
      });
    }
  });

  // AI Analytics Insights for admin dashboard
  app.post('/api/admin/ai/insights', isAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsersWithStats();
      const activities = await storage.getActivities();
      const categories = await storage.getCategories();
      
      // Calculate top categories
      const categoryCounts = activities.reduce((acc, activity) => {
        const category = categories.find(c => c.id === activity.categoryId);
        if (category) {
          acc[category.name] = (acc[category.name] || 0) + 1;
        }
        return acc;
      }, {} as Record<string, number>);
      
      const topCategories = Object.entries(categoryCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([name]) => name);

      const insights = await aiService.generateAnalyticsInsights({
        totalUsers: users.length,
        totalActivities: activities.length,
        topCategories,
        userGrowth: 15,
      });
      
      res.json({ insights });
    } catch (error) {
      console.error("AI insights error:", error);
      res.status(500).json({ error: 'Failed to generate insights' });
    }
  });

  // AI Activity Description Enhancer for admin
  app.post('/api/admin/ai/enhance-description', isAdmin, async (req, res) => {
    try {
      const { title, description } = req.body;
      
      if (!title || !description) {
        return res.status(400).json({ error: 'Title and description are required' });
      }

      const enhanced = await aiService.enhanceActivityDescription(title, description);
      res.json({ enhanced });
    } catch (error) {
      console.error("AI enhancement error:", error);
      res.status(500).json({ error: 'Failed to enhance description' });
    }
  });

  // AI-Enhanced Mystery Date Generator
  app.post('/api/ai/mystery-date-ideas', isAuthenticated, async (req: any, res) => {
    try {
      const { interests, budget, timeOfDay, location } = req.body;
      
      const ideas = await aiService.generateDateIdeas({
        interests: interests || [],
        budget: budget || 'moderate',
        timeOfDay: timeOfDay || 'evening',
        location: location || 'local area'
      });
      
      res.json({ ideas });
    } catch (error) {
      console.error("AI date ideas error:", error);
      res.status(500).json({ error: 'Failed to generate date ideas' });
    }
  });

  // Daily Relationship Quote - cached daily
  let dailyQuoteCache: { quote: string; date: string } | null = null;
  app.get('/api/daily-quote', async (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      
      // Return cached quote if it's from today
      if (dailyQuoteCache && dailyQuoteCache.date === today) {
        return res.json({ quote: dailyQuoteCache.quote });
      }
      
      // Generate new quote
      const systemMessage: aiService.ChatMessage = {
        role: 'system',
        content: `You are a relationship wisdom expert. Generate ONE inspiring, meaningful quote about love, relationships, partnership, or relationship goals. 
        The quote should be 1-2 sentences, uplifting, and relatable. 
        Focus on themes like: communication, trust, quality time, shared experiences, partnership benefits, emotional connection, or relationship growth.
        Return ONLY the quote text, no attribution, no quotation marks, no extra commentary.`
      };

      const userMessage: aiService.ChatMessage = {
        role: 'user',
        content: 'Generate a daily relationship quote.'
      };

      const quote = await aiService.chatCompletion([systemMessage, userMessage]);
      
      // Cache the quote
      dailyQuoteCache = { quote, date: today };
      
      res.json({ quote });
    } catch (error) {
      console.error("Daily quote error:", error);
      res.status(500).json({ error: 'Failed to generate quote' });
    }
  });

  // ===== PARTNER DASHBOARD ROUTES =====
  // Get partner's business entity
  app.get('/api/partner/business', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      res.json(business);
    } catch (error) {
      console.error("Error fetching business entity:", error);
      res.status(500).json({ message: "Failed to fetch business entity" });
    }
  });

  // Get partner's promo codes
  app.get('/api/partner/promo-codes', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const promoCodes = await storage.getPromoCodesByBusinessId(business.id);
      res.json(promoCodes);
    } catch (error) {
      console.error("Error fetching promo codes:", error);
      res.status(500).json({ message: "Failed to fetch promo codes" });
    }
  });

  // Get partner's transactions
  app.get('/api/partner/transactions', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const transactions = await storage.getTransactionsByBusinessId(business.id);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Get partner's revenue stats
  app.get('/api/partner/revenue-stats', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const stats = await storage.getBusinessRevenueStats(business.id);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching revenue stats:", error);
      res.status(500).json({ message: "Failed to fetch revenue stats" });
    }
  });

  // Get partner's pending payouts
  app.get('/api/partner/pending-payouts', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const pendingAmount = await storage.getBusinessPendingPayoutAmount(business.id);
      res.json({ pendingAmount });
    } catch (error) {
      console.error("Error fetching pending payouts:", error);
      res.status(500).json({ message: "Failed to fetch pending payouts" });
    }
  });

  // Get partner's tier information
  app.get('/api/partner/tier', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business || !business.partnershipTierId) {
        return res.status(404).json({ message: "Partnership tier not found" });
      }
      
      const tier = await storage.getPartnershipTier(business.partnershipTierId);
      res.json(tier);
    } catch (error) {
      console.error("Error fetching partnership tier:", error);
      res.status(500).json({ message: "Failed to fetch partnership tier" });
    }
  });

  // Get partner's redemptions with revenue share data
  app.get('/api/partner/redemptions', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const redemptions = await storage.getPartnerRedemptions(business.id);
      res.json(redemptions);
    } catch (error) {
      console.error("Error fetching redemptions:", error);
      res.status(500).json({ message: "Failed to fetch redemptions" });
    }
  });

  // Admin: Get all payouts
  app.get('/api/admin/payouts', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const payouts = await storage.getAllPayouts(status);
      
      // Transform to match frontend expectations
      const transformed = payouts.map(p => ({
        payout: {
          id: p.id,
          businessEntityId: p.businessEntityId,
          purchaseId: p.purchaseId,
          amount: p.amount,
          status: p.status,
          createdAt: p.createdAt,
          paidAt: p.payoutDate,
        },
        business: p.businessEntity ? {
          id: p.businessEntity.id,
          businessName: p.businessEntity.businessName,
        } : null,
        purchase: p.purchase ? {
          id: p.purchase.id,
          amount: p.purchase.amount,
        } : null,
      }));
      
      res.json(transformed);
    } catch (error) {
      console.error("Error fetching payouts:", error);
      res.status(500).json({ message: "Failed to fetch payouts" });
    }
  });

  // Admin: Mark payout as paid
  app.patch('/api/admin/payouts/:id/paid', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const payout = await storage.updatePayoutStatus(req.params.id, 'paid', new Date());
      res.json(payout);
    } catch (error) {
      console.error("Error updating payout:", error);
      res.status(500).json({ message: "Failed to update payout" });
    }
  });

  // Stripe Connect onboarding
  app.post('/api/partner/stripe-connect/start', isAuthenticated, isBusiness, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ message: "Stripe not configured" });
    }

    try {
      const business = await storage.getBusinessEntityByUserId(req.user.claims.sub);
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }

      // Create Stripe Connect account if doesn't exist
      let stripeAccountId = business.stripeAccountId;
      
      if (!stripeAccountId) {
        const account = await stripe.accounts.create({
          type: 'standard',
          email: business.contactEmail || undefined,
          business_profile: {
            name: business.businessName,
          },
        });
        stripeAccountId = account.id;
        
        await storage.updateBusinessEntity(business.id, {
          stripeAccountId: account.id,
          stripeAccountStatus: 'pending',
        });
      }

      // Create account link for onboarding
      const accountLink = await stripe.accountLinks.create({
        account: stripeAccountId,
        refresh_url: `${req.protocol}://${req.get('host')}/partner-dashboard?stripe_refresh=true`,
        return_url: `${req.protocol}://${req.get('host')}/partner-dashboard?stripe_success=true`,
        type: 'account_onboarding',
      });

      res.json({ url: accountLink.url });
    } catch (error: any) {
      console.error("Error starting Stripe Connect:", error);
      res.status(500).json({ message: "Failed to start Stripe Connect: " + error.message });
    }
  });

  // Check Stripe Connect account status
  app.get('/api/partner/stripe-connect/status', isAuthenticated, isBusiness, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ message: "Stripe not configured" });
    }

    try {
      const business = await storage.getBusinessEntityByUserId(req.user.claims.sub);
      if (!business || !business.stripeAccountId) {
        return res.json({ connected: false });
      }

      const account = await stripe.accounts.retrieve(business.stripeAccountId);
      const isActive = account.charges_enabled && account.details_submitted;
      
      // Update status in database and enable automatic split when active
      const newStatus = isActive ? 'active' : 'pending';
      const updateData: any = {};
      
      if (business.stripeAccountStatus !== newStatus) {
        updateData.stripeAccountStatus = newStatus;
      }
      
      // Enable automatic split when Stripe account becomes active
      if (isActive && !business.useAutomaticSplit) {
        updateData.useAutomaticSplit = true;
      }
      
      if (Object.keys(updateData).length > 0) {
        await storage.updateBusinessEntity(business.id, updateData);
      }

      res.json({
        connected: isActive,
        status: newStatus,
        accountId: business.stripeAccountId,
      });
    } catch (error: any) {
      console.error("Error checking Stripe status:", error);
      res.status(500).json({ message: "Failed to check Stripe status: " + error.message });
    }
  });

  // Update partner's business profile
  app.patch('/api/partner/business', isAuthenticated, isBusiness, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const business = await storage.getBusinessEntityByUserId(userId);
      
      if (!business) {
        return res.status(404).json({ message: "Business entity not found" });
      }
      
      const { businessName, businessType, location, website, description, contactEmail, contactPhone, useAutomaticSplit } = req.body;
      
      const updated = await storage.updateBusinessEntity(business.id, {
        businessName,
        businessType,
        location,
        website,
        description,
        contactEmail,
        contactPhone,
        useAutomaticSplit,
      });
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating business entity:", error);
      res.status(500).json({ message: "Failed to update business entity" });
    }
  });

  // Database schema diagnostic endpoint (admin only) - checks multiple tables
  app.get('/api/admin/database/schema-check', isAuthenticated, isAdmin, async (req, res) => {
    try {
      // Check prospect_businesses.image_url
      const prospectResult = await db.execute(sql`
        SELECT 
          column_name, 
          data_type, 
          character_maximum_length,
          is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'prospect_businesses' 
        AND column_name = 'image_url'
      `);
      
      // Check suggestions.image_url
      const suggestionsResult = await db.execute(sql`
        SELECT 
          column_name, 
          data_type, 
          character_maximum_length,
          is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'suggestions' 
        AND column_name = 'image_url'
      `);
      
      res.json({
        success: true,
        prospectBusinesses: {
          columnInfo: prospectResult.rows[0] || null,
          expectedType: 'text',
          needsMigration: prospectResult.rows[0]?.data_type !== 'text'
        },
        suggestions: {
          columnInfo: suggestionsResult.rows[0] || null,
          expectedType: 'text',
          needsMigration: suggestionsResult.rows[0]?.data_type !== 'text'
        }
      });
    } catch (error) {
      console.error("Error checking schema:", error);
      res.status(500).json({ error: "Failed to check database schema" });
    }
  });

  // Fix database schema for prospect_businesses.image_url column (admin only)
  app.post('/api/admin/database/fix-image-url-column', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('[DB FIX PROSPECTS] Starting prospect_businesses.image_url column migration...');
      
      // First check if the column exists and its type
      const checkResult = await db.execute(sql`
        SELECT data_type 
        FROM information_schema.columns 
        WHERE table_name = 'prospect_businesses' 
        AND column_name = 'image_url'
      `);
      
      const currentType = checkResult.rows[0]?.data_type;
      console.log('[DB FIX PROSPECTS] Current data_type:', currentType);
      
      if (currentType === 'text') {
        return res.json({ 
          success: true, 
          message: 'Prospect businesses column is already TEXT type - no migration needed',
          alreadyFixed: true
        });
      }
      
      // If column doesn't exist, add it
      if (!currentType) {
        console.log('[DB FIX PROSPECTS] Column does not exist, adding it...');
        await db.execute(sql`
          ALTER TABLE prospect_businesses 
          ADD COLUMN IF NOT EXISTS image_url TEXT
        `);
        console.log('[DB FIX PROSPECTS] ✅ Successfully added image_url column as TEXT');
        
        return res.json({ 
          success: true, 
          message: 'Successfully added image_url column as TEXT type to prospect_businesses',
          alreadyFixed: false
        });
      }
      
      // If column exists but wrong type, alter it
      console.log('[DB FIX PROSPECTS] Altering column from', currentType, 'to TEXT...');
      await db.execute(sql`
        ALTER TABLE prospect_businesses 
        ALTER COLUMN image_url TYPE TEXT
      `);
      
      console.log('[DB FIX PROSPECTS] ✅ Successfully altered column to TEXT');
      
      res.json({ 
        success: true, 
        message: 'Successfully updated prospect_businesses.image_url column to TEXT type',
        alreadyFixed: false
      });
    } catch (error) {
      console.error("[DB FIX PROSPECTS] ❌ Error fixing schema:", error);
      res.status(500).json({ 
        error: "Failed to fix database schema",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Fix database schema for suggestions.image_url column (admin only)
  app.post('/api/admin/database/fix-suggestions-image-url', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('[DB FIX SUGGESTIONS] Starting suggestions.image_url column migration...');
      
      // First check if the column exists and its type
      const checkResult = await db.execute(sql`
        SELECT data_type 
        FROM information_schema.columns 
        WHERE table_name = 'suggestions' 
        AND column_name = 'image_url'
      `);
      
      const currentType = checkResult.rows[0]?.data_type;
      console.log('[DB FIX SUGGESTIONS] Current data_type:', currentType);
      
      if (currentType === 'text') {
        return res.json({ 
          success: true, 
          message: 'Suggestions column is already TEXT type - no migration needed',
          alreadyFixed: true
        });
      }
      
      // If column doesn't exist, add it
      if (!currentType) {
        console.log('[DB FIX SUGGESTIONS] Column does not exist, adding it...');
        await db.execute(sql`
          ALTER TABLE suggestions 
          ADD COLUMN IF NOT EXISTS image_url TEXT
        `);
        console.log('[DB FIX SUGGESTIONS] ✅ Successfully added image_url column as TEXT');
        
        return res.json({ 
          success: true, 
          message: 'Successfully added image_url column as TEXT type to suggestions',
          alreadyFixed: false
        });
      }
      
      // If column exists but wrong type, alter it
      console.log('[DB FIX SUGGESTIONS] Altering column from', currentType, 'to TEXT...');
      await db.execute(sql`
        ALTER TABLE suggestions 
        ALTER COLUMN image_url TYPE TEXT
      `);
      
      console.log('[DB FIX SUGGESTIONS] ✅ Successfully altered column to TEXT');
      
      res.json({ 
        success: true, 
        message: 'Successfully updated suggestions.image_url column to TEXT type',
        alreadyFixed: false
      });
    } catch (error) {
      console.error("[DB FIX SUGGESTIONS] ❌ Error fixing schema:", error);
      res.status(500).json({ 
        error: "Failed to fix database schema for suggestions",
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Get ingestion job statistics (admin only)
  app.get('/api/admin/ingestion/stats', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const stats = await storage.getIngestionJobStats();
      res.json(stats);
    } catch (error) {
      console.error('[INGESTION] Error fetching stats:', error);
      res.status(500).json({
        error: 'Failed to fetch ingestion stats',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Start processing ingestion jobs (admin only)
  app.post('/api/admin/ingestion/start-worker', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { maxJobs } = req.body;
      const { ingestionWorker } = await import('./services/ingestionWorker');

      if (ingestionWorker.isWorkerRunning()) {
        return res.status(409).json({
          error: 'Worker is already running',
        });
      }

      console.log(`[INGESTION] Starting worker (maxJobs: ${maxJobs || 'unlimited'})...`);

      // Start worker in background (don't wait for it to complete)
      ingestionWorker.processPendingJobs(maxJobs).catch(error => {
        console.error('[INGESTION] Worker error:', error);
      });

      res.json({
        success: true,
        message: 'Ingestion worker started',
      });
    } catch (error) {
      console.error('[INGESTION] Error starting worker:', error);
      res.status(500).json({
        error: 'Failed to start ingestion worker',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Get worker status (admin only)
  app.get('/api/admin/ingestion/worker-status', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { ingestionWorker } = await import('./services/ingestionWorker');
      
      res.json({
        isRunning: ingestionWorker.isWorkerRunning(),
        stats: ingestionWorker.getStats(),
      });
    } catch (error) {
      console.error('[INGESTION] Error fetching worker status:', error);
      res.status(500).json({
        error: 'Failed to fetch worker status',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Retry failed jobs (admin only)
  app.post('/api/admin/ingestion/retry-failed', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { ingestionWorker } = await import('./services/ingestionWorker');

      if (ingestionWorker.isWorkerRunning()) {
        return res.status(409).json({
          error: 'Worker is already running',
        });
      }

      console.log('[INGESTION] Retrying failed jobs...');

      // Start retry in background
      ingestionWorker.retryFailedJobs().catch(error => {
        console.error('[INGESTION] Retry error:', error);
      });

      res.json({
        success: true,
        message: 'Retrying failed jobs',
      });
    } catch (error) {
      console.error('[INGESTION] Error retrying failed jobs:', error);
      res.status(500).json({
        error: 'Failed to retry failed jobs',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Initialize batch ingestion jobs (admin only) - creates jobs for all city/category combinations
  app.post('/api/admin/ingestion/initialize-jobs', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('[INGESTION] Initializing batch jobs...');
      
      // Import configuration
      const { TOP_50_US_CITIES } = await import('./config/placesIngestion');
      
      // Fetch all categories
      const allCategories = await storage.getCategories();
      console.log(`[INGESTION] Found ${allCategories.length} categories, ${TOP_50_US_CITIES.length} cities`);
      
      // Build all jobs upfront for batch insertion
      const allJobs: InsertIngestionJob[] = [];
      for (const city of TOP_50_US_CITIES) {
        for (const category of allCategories) {
          allJobs.push({
            cityName: city.name,
            cityState: city.state,
            categoryId: category.id,
            status: 'pending',
          });
        }
      }
      
      console.log(`[INGESTION] Creating ${allJobs.length} jobs in batch...`);
      
      // Batch insert all jobs at once
      const result = await storage.batchCreateIngestionJobs(allJobs);
      
      console.log(`[INGESTION] ✅ Created ${result.created} jobs, ${result.duplicates} duplicates`);
      
      res.json({
        success: true,
        summary: {
          created: result.created,
          skipped: result.duplicates,
          total: allJobs.length,
        },
      });
    } catch (error) {
      console.error('[INGESTION] ❌ Error initializing jobs:', error);
      res.status(500).json({
        error: 'Failed to initialize ingestion jobs',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Create ingestion tracking tables for Google Places batch imports (admin only)
  app.post('/api/admin/database/create-ingestion-tables', isAuthenticated, isAdmin, async (req, res) => {
    try {
      console.log('[DB MIGRATION] Creating ingestion tracking tables...');
      
      // Check if tables already exist
      const checkJobsTable = await db.execute(sql`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'ingestion_jobs'
        ) as exists
      `);
      
      const checkResultsTable = await db.execute(sql`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'ingestion_results'
        ) as exists
      `);
      
      const jobsTableExists = checkJobsTable.rows[0]?.exists;
      const resultsTableExists = checkResultsTable.rows[0]?.exists;
      
      if (jobsTableExists && resultsTableExists) {
        console.log('[DB MIGRATION] Tables already exist - no migration needed');
        return res.json({
          success: true,
          message: 'Ingestion tracking tables already exist',
          alreadyExists: true,
        });
      }
      
      // Create ingestion_jobs table
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS ingestion_jobs (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
          city_name VARCHAR(100) NOT NULL,
          city_state VARCHAR(2) NOT NULL,
          category_id VARCHAR NOT NULL,
          status VARCHAR(20) DEFAULT 'pending' NOT NULL,
          total_results INTEGER DEFAULT 0,
          success_count INTEGER DEFAULT 0,
          failure_count INTEGER DEFAULT 0,
          retry_count INTEGER DEFAULT 0,
          error_message TEXT,
          started_at TIMESTAMP,
          completed_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW(),
          CONSTRAINT ingestion_jobs_category_id_fkey 
            FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
        )
      `);
      console.log('[DB MIGRATION] ✅ Created ingestion_jobs table');
      
      // Create ingestion_results table
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS ingestion_results (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
          job_id VARCHAR NOT NULL,
          place_id VARCHAR(200) NOT NULL,
          place_name VARCHAR(300) NOT NULL,
          formatted_address VARCHAR(500),
          latitude DOUBLE PRECISION,
          longitude DOUBLE PRECISION,
          website_url TEXT,
          phone_number VARCHAR(50),
          rating DOUBLE PRECISION,
          user_rating_count INTEGER,
          photo_urls TEXT[],
          place_types TEXT[],
          editorial_summary TEXT,
          status VARCHAR(20) DEFAULT 'pending' NOT NULL,
          activity_id VARCHAR,
          skip_reason TEXT,
          created_at TIMESTAMP DEFAULT NOW(),
          CONSTRAINT ingestion_results_job_id_fkey 
            FOREIGN KEY (job_id) REFERENCES ingestion_jobs(id) ON DELETE CASCADE,
          CONSTRAINT ingestion_results_activity_id_fkey
            FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
        )
      `);
      console.log('[DB MIGRATION] ✅ Created ingestion_results table');
      
      // Create indexes
      await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_status ON ingestion_jobs(status)`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_category ON ingestion_jobs(category_id)`);
      await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_ingestion_jobs_city_category_unique ON ingestion_jobs(city_name, city_state, category_id)`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_ingestion_results_job ON ingestion_results(job_id)`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_ingestion_results_place_id ON ingestion_results(place_id)`);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS idx_ingestion_results_status ON ingestion_results(status)`);
      console.log('[DB MIGRATION] ✅ Created indexes');
      
      res.json({
        success: true,
        message: 'Successfully created ingestion tracking tables and indexes',
        alreadyExists: false,
      });
    } catch (error) {
      console.error('[DB MIGRATION] ❌ Error creating ingestion tables:', error);
      res.status(500).json({
        error: 'Failed to create ingestion tracking tables',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Promotion endpoints - convert ingestion results to live activities
  
  // Get promotion statistics (admin only)
  app.get('/api/admin/promotion/stats', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { promotionService } = await import('./services/promotionService');
      const stats = await promotionService.getPromotionStats();
      res.json(stats);
    } catch (error) {
      console.error('[PROMOTION] Error fetching stats:', error);
      res.status(500).json({
        error: 'Failed to fetch promotion stats',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Promote all pending ingestion results to activities (admin only)
  app.post('/api/admin/promotion/promote-all', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { promotionService } = await import('./services/promotionService');
      
      console.log('[PROMOTION] Starting bulk promotion of all pending results...');
      
      // Start promotion in background (don't wait for it to complete)
      promotionService.promoteAllPending().catch(error => {
        // Check if promotion is already running
        if (error && typeof error === 'object' && 'code' in error && error.code === 'PROMOTION_IN_PROGRESS') {
          console.log('[PROMOTION] Skipped - promotion already in progress');
        } else {
          console.error('[PROMOTION] Promotion error:', error);
        }
      });

      res.json({
        success: true,
        message: 'Promotion started in background',
      });
    } catch (error) {
      // Check if promotion is already running
      if (error && typeof error === 'object' && 'code' in error && error.code === 'PROMOTION_IN_PROGRESS') {
        res.status(409).json({
          error: 'Promotion already in progress',
          details: error instanceof Error ? error.message : String(error),
        });
        return;
      }

      console.error('[PROMOTION] Error starting promotion:', error);
      res.status(500).json({
        error: 'Failed to start promotion',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // Promote a batch of pending ingestion results (admin only)
  app.post('/api/admin/promotion/promote-batch', isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { limit } = req.body;
      const { promotionService } = await import('./services/promotionService');
      
      console.log(`[PROMOTION] Starting batch promotion (limit: ${limit || 'unlimited'})...`);
      
      const stats = await promotionService.promoteAllPending(limit);
      
      res.json({
        success: true,
        stats,
      });
    } catch (error) {
      // Check if promotion is already running
      if (error && typeof error === 'object' && 'code' in error && error.code === 'PROMOTION_IN_PROGRESS') {
        res.status(409).json({
          error: 'Promotion already in progress',
          details: error instanceof Error ? error.message : String(error),
        });
        return;
      }

      console.error('[PROMOTION] Error promoting batch:', error);
      res.status(500).json({
        error: 'Failed to promote batch',
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
