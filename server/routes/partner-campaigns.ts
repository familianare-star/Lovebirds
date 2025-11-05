import { Router } from "express";
import { partnerCampaignService } from "../services/PartnerCampaignService";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { insertPartnerCampaignSchema } from "@shared/schema";
import { z } from "zod";

export const partnerCampaignsRouter = Router();

// Get all campaigns for business
partnerCampaignsRouter.get('/', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const campaigns = await partnerCampaignService.getCampaignsByBusiness(businessEntity.id);
    res.json(campaigns);
  } catch (error) {
    console.error("Error fetching campaigns:", error);
    res.status(500).json({ message: "Failed to fetch campaigns" });
  }
});

// Get active campaigns
partnerCampaignsRouter.get('/active', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const campaigns = await partnerCampaignService.getActiveCampaigns(businessEntity.id);
    res.json(campaigns);
  } catch (error) {
    console.error("Error fetching active campaigns:", error);
    res.status(500).json({ message: "Failed to fetch active campaigns" });
  }
});

// Get campaign by ID
partnerCampaignsRouter.get('/:id', isAuthenticated, async (req: any, res) => {
  try {
    const campaign = await partnerCampaignService.getCampaignById(req.params.id);
    
    if (!campaign) {
      return res.status(404).json({ message: "Campaign not found" });
    }

    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity || campaign.businessEntityId !== businessEntity.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json(campaign);
  } catch (error) {
    console.error("Error fetching campaign:", error);
    res.status(500).json({ message: "Failed to fetch campaign" });
  }
});

// Get campaign performance
partnerCampaignsRouter.get('/:id/performance', isAuthenticated, async (req: any, res) => {
  try {
    const performance = await partnerCampaignService.getCampaignPerformance(req.params.id);
    
    if (!performance) {
      return res.status(404).json({ message: "Campaign not found" });
    }

    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity || performance.businessEntityId !== businessEntity.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    res.json(performance);
  } catch (error) {
    console.error("Error fetching campaign performance:", error);
    res.status(500).json({ message: "Failed to fetch campaign performance" });
  }
});

// Create campaign
partnerCampaignsRouter.post('/', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const data = insertPartnerCampaignSchema.parse({
      ...req.body,
      businessEntityId: businessEntity.id
    });

    const campaign = await partnerCampaignService.createCampaign(data);
    res.status(201).json(campaign);
  } catch (error) {
    console.error("Error creating campaign:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid campaign data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to create campaign" });
  }
});

// Update campaign
partnerCampaignsRouter.patch('/:id', isAuthenticated, async (req: any, res) => {
  try {
    const campaign = await partnerCampaignService.getCampaignById(req.params.id);
    
    if (!campaign) {
      return res.status(404).json({ message: "Campaign not found" });
    }

    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity || campaign.businessEntityId !== businessEntity.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const data = insertPartnerCampaignSchema.partial().parse(req.body);
    const updated = await partnerCampaignService.updateCampaign(req.params.id, data);
    res.json(updated);
  } catch (error) {
    console.error("Error updating campaign:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid campaign data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to update campaign" });
  }
});

// Delete campaign
partnerCampaignsRouter.delete('/:id', isAuthenticated, async (req: any, res) => {
  try {
    const campaign = await partnerCampaignService.getCampaignById(req.params.id);
    
    if (!campaign) {
      return res.status(404).json({ message: "Campaign not found" });
    }

    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity || campaign.businessEntityId !== businessEntity.id) {
      return res.status(403).json({ message: "Access denied" });
    }

    await partnerCampaignService.deleteCampaign(req.params.id);
    res.json({ message: "Campaign deleted successfully" });
  } catch (error) {
    console.error("Error deleting campaign:", error);
    res.status(500).json({ message: "Failed to delete campaign" });
  }
});
