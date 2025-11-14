import { Router } from "express";
import { storage } from "../storage";
import { isAuthenticated, isBusiness } from "../replitAuth";
import { insertActivitySchema } from "@shared/schema";
import { z } from "zod";
import { geocodeLocation } from "../utils/geocoding";

export const partnerDashboardSimpleRouter = Router();

// Get business entity for current user
partnerDashboardSimpleRouter.get('/business', isAuthenticated, isBusiness, async (req: any, res) => {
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

// Get partnership tier for business
partnerDashboardSimpleRouter.get('/tier', isAuthenticated, isBusiness, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const business = await storage.getBusinessEntityByUserId(userId);
    
    if (!business || !business.partnershipTierId) {
      return res.status(404).json({ message: "Partnership tier not found" });
    }
    
    const tiers = await storage.getPartnershipTiers();
    const tier = tiers.find(t => t.id === business.partnershipTierId);
    
    if (!tier) {
      return res.status(404).json({ message: "Partnership tier not found" });
    }
    
    res.json(tier);
  } catch (error) {
    console.error("Error fetching partnership tier:", error);
    res.status(500).json({ message: "Failed to fetch partnership tier" });
  }
});

// Get redemptions for business
partnerDashboardSimpleRouter.get('/redemptions', isAuthenticated, isBusiness, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const business = await storage.getBusinessEntityByUserId(userId);
    
    if (!business) {
      return res.status(404).json({ message: "Business entity not found" });
    }
    
    // Get all purchases where redemption codes were generated for this business's packages
    const redemptions = await storage.getPartnerRedemptions(business.id);
    
    res.json(redemptions);
  } catch (error) {
    console.error("Error fetching redemptions:", error);
    res.status(500).json({ message: "Failed to fetch redemptions" });
  }
});

// Get partner's submitted activities
partnerDashboardSimpleRouter.get('/activities', isAuthenticated, isBusiness, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const business = await storage.getBusinessEntityByUserId(userId);
    
    if (!business) {
      return res.status(404).json({ message: "Business entity not found" });
    }
    
    const activities = await storage.getActivitiesByBusinessEntity(business.id);
    res.json(activities);
  } catch (error) {
    console.error("Error fetching partner activities:", error);
    res.status(500).json({ message: "Failed to fetch activities" });
  }
});

// Create new activity (pending approval)
partnerDashboardSimpleRouter.post('/activities', isAuthenticated, isBusiness, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const business = await storage.getBusinessEntityByUserId(userId);
    
    if (!business) {
      return res.status(404).json({ message: "Business entity not found" });
    }
    
    // Geocode the location to get latitude and longitude
    let latitude = null;
    let longitude = null;
    
    if (req.body.location) {
      const geocoded = await geocodeLocation(req.body.location);
      if (geocoded) {
        latitude = geocoded.latitude;
        longitude = geocoded.longitude;
      }
    }
    
    const activityData = insertActivitySchema.parse({
      ...req.body,
      latitude,
      longitude,
      businessEntityId: business.id,
      submittedByUserId: userId,
      status: 'pending',
      revenueSharePercent: req.body.revenueSharePercent || business.defaultRevenueSharePercent,
    });
    
    const activity = await storage.createActivity(activityData);
    res.status(201).json(activity);
  } catch (error) {
    console.error("Error creating activity:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid activity data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to create activity" });
  }
});
