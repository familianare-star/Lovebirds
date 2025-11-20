import { Router } from "express";
import { activityService } from "../services/ActivityService";
import { isAuthenticated, isAdmin } from "../replitAuth";
import { insertFavoriteSchema, insertReviewSchema } from "@shared/schema";
import { storage } from "../storage";
import { z } from "zod";

export const activitiesRouter = Router();

// Get all activities with optional filtering and pagination
activitiesRouter.get('/', async (req, res) => {
  try {
    const { categoryId, search, priceRange, timeOfDay, duration, userLat, userLon, location, radius, limit, offset } = req.query;
    
    const filters = {
      categoryId: categoryId as string | undefined,
      search: search as string | undefined,
      priceRange: priceRange as string | undefined,
      timeOfDay: timeOfDay as string | undefined,
      duration: duration as string | undefined,
      userLat: userLat ? parseFloat(userLat as string) : undefined,
      userLon: userLon ? parseFloat(userLon as string) : undefined,
      location: location as string | undefined,
      radius: radius ? parseFloat(radius as string) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    };

    const result = await activityService.getActivities(filters);
    res.json(result);
  } catch (error) {
    console.error("Error fetching activities:", error);
    res.status(500).json({ message: "Failed to fetch activities" });
  }
});

// Get featured activities
activitiesRouter.get('/featured', async (req, res) => {
  try {
    const featured = await activityService.getFeaturedActivities();
    res.json(featured);
  } catch (error) {
    console.error("Error fetching featured activities:", error);
    res.status(500).json({ message: "Failed to fetch featured activities" });
  }
});

// Get activity by ID
activitiesRouter.get('/:id', async (req, res) => {
  try {
    const activity = await activityService.getActivityById(req.params.id);
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" });
    }
    res.json(activity);
  } catch (error) {
    console.error("Error fetching activity:", error);
    res.status(500).json({ message: "Failed to fetch activity" });
  }
});

// Get activity reviews
activitiesRouter.get('/:activityId/reviews', async (req, res) => {
  try {
    const reviews = await storage.getReviewsByActivityId(req.params.activityId);
    res.json(reviews);
  } catch (error) {
    console.error("Error fetching reviews:", error);
    res.status(500).json({ message: "Failed to fetch reviews" });
  }
});

// Get activity rating
activitiesRouter.get('/:activityId/rating', async (req, res) => {
  try {
    const rating = await activityService.getActivityRating(req.params.activityId);
    res.json(rating);
  } catch (error) {
    console.error("Error fetching rating:", error);
    res.status(500).json({ message: "Failed to fetch rating" });
  }
});

// Create review (authenticated)
activitiesRouter.post('/:activityId/reviews', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const data = insertReviewSchema.parse({
      ...req.body,
      activityId: req.params.activityId,
      userId,
    });
    
    const review = await storage.createReview(data);
    res.status(201).json(review);
  } catch (error) {
    console.error("Error creating review:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid review data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to create review" });
  }
});

// Update review (authenticated)
activitiesRouter.put('/reviews/:reviewId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const review = await storage.getReview(req.params.reviewId);
    
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }
    
    if (review.userId !== userId) {
      return res.status(403).json({ message: "Not authorized to update this review" });
    }
    
    const data = insertReviewSchema.partial().parse(req.body);
    const updatedReview = await storage.updateReview(req.params.reviewId, data);
    res.json(updatedReview);
  } catch (error) {
    console.error("Error updating review:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid review data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to update review" });
  }
});

// Delete review (authenticated)
activitiesRouter.delete('/reviews/:reviewId', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const review = await storage.getReview(req.params.reviewId);
    
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }
    
    if (review.userId !== userId) {
      return res.status(403).json({ message: "Not authorized to delete this review" });
    }
    
    await storage.deleteReview(req.params.reviewId);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting review:", error);
    res.status(500).json({ message: "Failed to delete review" });
  }
});

// Admin: Get pending activities
activitiesRouter.get('/admin/pending', isAuthenticated, isAdmin, async (req: any, res) => {
  try {
    const pendingActivities = await storage.getActivitiesByStatus('pending');
    res.json(pendingActivities);
  } catch (error) {
    console.error("Error fetching pending activities:", error);
    res.status(500).json({ message: "Failed to fetch pending activities" });
  }
});

// Admin: Approve activity
activitiesRouter.post('/admin/:id/approve', isAuthenticated, isAdmin, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const activity = await storage.updateActivityStatus(req.params.id, 'approved', userId);
    
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" });
    }
    
    res.json(activity);
  } catch (error) {
    console.error("Error approving activity:", error);
    res.status(500).json({ message: "Failed to approve activity" });
  }
});

// Admin: Reject activity
activitiesRouter.post('/admin/:id/reject', isAuthenticated, isAdmin, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const activity = await storage.updateActivityStatus(req.params.id, 'rejected', userId);
    
    if (!activity) {
      return res.status(404).json({ message: "Activity not found" });
    }
    
    res.json(activity);
  } catch (error) {
    console.error("Error rejecting activity:", error);
    res.status(500).json({ message: "Failed to reject activity" });
  }
});
