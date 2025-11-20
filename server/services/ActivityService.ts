import { storage } from "../storage";
import { calculateDistance, formatDistance } from "../utils/distance";
import { geocodeLocation } from "../utils/geocoding";
import type { ActivityWithCategory } from "@shared/schema";

export interface ActivityFilters {
  categoryId?: string;
  search?: string;
  priceRange?: string;
  timeOfDay?: string;
  duration?: string;
  userLat?: number;
  userLon?: number;
  location?: string;
  radius?: number;
  limit?: number;
  offset?: number;
}

export class ActivityService {
  /**
   * Get activities with optional filtering and location-based sorting
   * Returns both activities and total count for pagination
   */
  async getActivities(filters: ActivityFilters): Promise<{
    activities: (ActivityWithCategory & { distance?: number | null })[];
    total: number;
  }> {
    let activities = await storage.getActivities();

    // Filter by category
    if (filters.categoryId) {
      activities = activities.filter(a => a.category.id === filters.categoryId);
    }

    // Filter by search query (title or description)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      activities = activities.filter(a =>
        a.title.toLowerCase().includes(searchLower) ||
        a.description.toLowerCase().includes(searchLower)
      );
    }

    // Filter by price range
    if (filters.priceRange && filters.priceRange !== 'all') {
      activities = activities.filter(a => a.priceRange === filters.priceRange);
    }

    // Filter by time of day
    if (filters.timeOfDay && filters.timeOfDay !== 'all') {
      activities = activities.filter(a => 
        a.timeOfDay === filters.timeOfDay || a.timeOfDay === 'all'
      );
    }

    // Filter by duration
    if (filters.duration && filters.duration !== 'all') {
      activities = activities.filter(a => a.duration === filters.duration);
    }

    // Handle location-based filtering and sorting
    let userCoordinates: { lat: number; lon: number } | null = null;

    // Priority 1: Custom location search (geocode it)
    if (filters.location) {
      const geocoded = await geocodeLocation(filters.location);
      if (geocoded) {
        userCoordinates = { lat: geocoded.latitude, lon: geocoded.longitude };
      }
    }
    // Priority 2: User's GPS coordinates
    else if (filters.userLat !== undefined && filters.userLon !== undefined) {
      userCoordinates = { lat: filters.userLat, lon: filters.userLon };
    }

    // Calculate distances if we have user coordinates
    let activitiesWithDistance: (ActivityWithCategory & { distance?: number | null })[] = activities;
    
    if (userCoordinates) {
      activitiesWithDistance = activities.map(activity => {
        // Check if featured status is still valid
        const isFeaturedNow = activity.featured && 
          (!activity.featuredUntil || new Date(activity.featuredUntil) > new Date());
        
        if (activity.latitude && activity.longitude) {
          const distance = calculateDistance(
            userCoordinates!.lat,
            userCoordinates!.lon,
            activity.latitude,
            activity.longitude
          );
          return { ...activity, distance, featured: isFeaturedNow };
        }
        return { ...activity, distance: null, featured: isFeaturedNow };
      });

      // Filter by radius if specified (radius is in miles, distance is already in miles)
      if (filters.radius !== undefined && filters.radius > 0) {
        activitiesWithDistance = activitiesWithDistance.filter(a => 
          a.distance !== null && a.distance !== undefined && a.distance <= filters.radius!
        );
      }

      // Sort: distance first (closest activities appear first)
      // Featured status is retained for badge display but doesn't affect ordering
      activitiesWithDistance.sort((a, b) => {
        // Sort by distance (closest first)
        if (a.distance !== null && a.distance !== undefined && b.distance !== null && b.distance !== undefined) {
          return a.distance - b.distance;
        }
        // Activities with distance come before those without
        if (a.distance !== null && a.distance !== undefined) return -1;
        if (b.distance !== null && b.distance !== undefined) return 1;
        return 0;
      });
    } else {
      // No location data: check featured expiry and sort by featured status
      activitiesWithDistance = activities.map(activity => {
        const isFeaturedNow = activity.featured && 
          (!activity.featuredUntil || new Date(activity.featuredUntil) > new Date());
        return {
          ...activity,
          featured: isFeaturedNow,
        };
      });
      
      activitiesWithDistance.sort((a, b) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return 0;
      });
    }

    // Get total count before pagination
    const total = activitiesWithDistance.length;

    // Apply pagination
    const limit = filters.limit || 24; // Default to 24 activities per page (3x8 grid)
    const offset = filters.offset || 0;
    const paginatedActivities = activitiesWithDistance.slice(offset, offset + limit);

    return {
      activities: paginatedActivities,
      total,
    };
  }

  /**
   * Get featured activities (with expiration check)
   */
  async getFeaturedActivities(): Promise<ActivityWithCategory[]> {
    const activities = await storage.getActivities();
    
    // Filter and validate featured status against expiration
    return activities
      .filter(a => a.featured && (!a.featuredUntil || new Date(a.featuredUntil) > new Date()))
      .map(a => ({
        ...a,
        featured: true, // Explicitly set to true since we've validated it
      }));
  }

  /**
   * Get activity by ID
   */
  async getActivityById(id: string): Promise<ActivityWithCategory | undefined> {
    return await storage.getActivity(id);
  }

  /**
   * Get activity rating statistics
   */
  async getActivityRating(activityId: string): Promise<{ averageRating: number; totalReviews: number }> {
    const reviews = await storage.getReviewsByActivityId(activityId);
    
    if (reviews.length === 0) {
      return { averageRating: 0, totalReviews: 0 };
    }

    const totalRating = reviews.reduce((sum: number, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    return {
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews: reviews.length
    };
  }
}

export const activityService = new ActivityService();
