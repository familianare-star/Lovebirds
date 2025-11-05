import { Router } from "express";
import { partnerMilestoneService } from "../services/PartnerMilestoneService";
import { isAuthenticated } from "../replitAuth";
import { storage } from "../storage";
import { insertPartnerGoalSchema } from "@shared/schema";
import { z } from "zod";

export const partnerMilestonesRouter = Router();

// Get milestones for business
partnerMilestonesRouter.get('/milestones', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const milestones = await partnerMilestoneService.getMilestonesByBusiness(businessEntity.id);
    res.json(milestones);
  } catch (error) {
    console.error("Error fetching milestones:", error);
    res.status(500).json({ message: "Failed to fetch milestones" });
  }
});

// Get achieved milestones
partnerMilestonesRouter.get('/milestones/achieved', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const milestones = await partnerMilestoneService.getAchievedMilestones(businessEntity.id);
    res.json(milestones);
  } catch (error) {
    console.error("Error fetching achieved milestones:", error);
    res.status(500).json({ message: "Failed to fetch achieved milestones" });
  }
});

// Get goals for business
partnerMilestonesRouter.get('/goals', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const goals = await partnerMilestoneService.getGoalsByBusiness(businessEntity.id);
    res.json(goals);
  } catch (error) {
    console.error("Error fetching goals:", error);
    res.status(500).json({ message: "Failed to fetch goals" });
  }
});

// Get active goals
partnerMilestonesRouter.get('/goals/active', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const goals = await partnerMilestoneService.getActiveGoals(businessEntity.id);
    res.json(goals);
  } catch (error) {
    console.error("Error fetching active goals:", error);
    res.status(500).json({ message: "Failed to fetch active goals" });
  }
});

// Create goal
partnerMilestonesRouter.post('/goals', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const data = insertPartnerGoalSchema.parse({
      ...req.body,
      businessEntityId: businessEntity.id
    });

    const goal = await partnerMilestoneService.createGoal(data);
    res.status(201).json(goal);
  } catch (error) {
    console.error("Error creating goal:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid goal data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to create goal" });
  }
});

// Update goal progress
partnerMilestonesRouter.patch('/goals/:id/progress', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    // Verify goal belongs to this business entity
    const goals = await partnerMilestoneService.getGoalsByBusiness(businessEntity.id);
    const goalExists = goals.find(g => g.id === req.params.id);
    
    if (!goalExists) {
      return res.status(404).json({ message: "Goal not found or access denied" });
    }

    const { currentValue } = req.body;
    const updated = await partnerMilestoneService.updateGoalProgress(req.params.id, currentValue);
    
    if (!updated) {
      return res.status(404).json({ message: "Goal not found" });
    }

    res.json(updated);
  } catch (error) {
    console.error("Error updating goal progress:", error);
    res.status(500).json({ message: "Failed to update goal progress" });
  }
});
