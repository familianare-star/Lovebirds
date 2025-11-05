import { Router } from "express";
import { partnerAnalyticsService } from "../services/PartnerAnalyticsService";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { z } from "zod";

export const partnerAnalyticsRouter = Router();

// Track analytics event
partnerAnalyticsRouter.post('/events', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    // Validate event data with Zod
    const eventSchema = z.object({
      eventType: z.string().min(1),
      eventData: z.record(z.unknown()).optional(),
      source: z.string().optional(),
      userAgent: z.string().optional(),
    });

    const validated = eventSchema.parse(req.body);

    const event = await partnerAnalyticsService.trackEvent({
      businessEntityId: businessEntity.id,
      ...validated
    });

    res.status(201).json(event);
  } catch (error) {
    console.error("Error tracking event:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid event data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to track event" });
  }
});

// Get conversion funnel
partnerAnalyticsRouter.get('/funnel', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const funnel = await partnerAnalyticsService.getConversionFunnel(businessEntity.id, start, end);
    res.json(funnel);
  } catch (error) {
    console.error("Error fetching conversion funnel:", error);
    res.status(500).json({ message: "Failed to fetch conversion funnel" });
  }
});

// Get traffic sources
partnerAnalyticsRouter.get('/traffic-sources', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const sources = await partnerAnalyticsService.getTrafficSources(businessEntity.id, start, end);
    res.json(sources);
  } catch (error) {
    console.error("Error fetching traffic sources:", error);
    res.status(500).json({ message: "Failed to fetch traffic sources" });
  }
});

// Get redemption patterns
partnerAnalyticsRouter.get('/redemption-patterns', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const patterns = await partnerAnalyticsService.getRedemptionPatterns(businessEntity.id, start, end);
    res.json(patterns);
  } catch (error) {
    console.error("Error fetching redemption patterns:", error);
    res.status(500).json({ message: "Failed to fetch redemption patterns" });
  }
});

// Get benchmark data
partnerAnalyticsRouter.get('/benchmark', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const benchmark = await partnerAnalyticsService.getBenchmarkData(businessEntity.id);
    res.json(benchmark);
  } catch (error) {
    console.error("Error fetching benchmark data:", error);
    res.status(500).json({ message: "Failed to fetch benchmark data" });
  }
});

// Get customer insights
partnerAnalyticsRouter.get('/customer-insights', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const insights = await partnerAnalyticsService.getCustomerInsights(businessEntity.id, start, end);
    res.json(insights);
  } catch (error) {
    console.error("Error fetching customer insights:", error);
    res.status(500).json({ message: "Failed to fetch customer insights" });
  }
});

// Get revenue by period
partnerAnalyticsRouter.get('/revenue', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const { period, startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();
    const periodType = (period as 'daily' | 'weekly' | 'monthly') || 'daily';

    const revenue = await partnerAnalyticsService.getRevenueByPeriod(businessEntity.id, periodType, start, end);
    res.json(revenue);
  } catch (error) {
    console.error("Error fetching revenue data:", error);
    res.status(500).json({ message: "Failed to fetch revenue data" });
  }
});
