import { Router } from "express";
import { storage } from "../storage";

export const partnershipTiersRouter = Router();

// Get all active partnership tiers (public route)
partnershipTiersRouter.get('/', async (req, res) => {
  try {
    const tiers = await storage.getPartnershipTiers();
    const activeTiers = tiers.filter(t => t.isActive);
    res.json(activeTiers);
  } catch (error) {
    console.error("Error fetching partnership tiers:", error);
    res.status(500).json({ message: "Failed to fetch partnership tiers" });
  }
});

// Get single tier by slug (public route)
partnershipTiersRouter.get('/:slug', async (req, res) => {
  try {
    const tiers = await storage.getPartnershipTiers();
    const tier = tiers.find(t => t.slug === req.params.slug && t.isActive);
    
    if (!tier) {
      return res.status(404).json({ message: "Partnership tier not found" });
    }
    
    res.json(tier);
  } catch (error) {
    console.error("Error fetching partnership tier:", error);
    res.status(500).json({ message: "Failed to fetch partnership tier" });
  }
});
