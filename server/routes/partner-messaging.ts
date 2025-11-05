import { Router } from "express";
import { partnerMessagingService } from "../services/PartnerMessagingService";
import { isAuthenticated, isAdmin } from "../replitAuth";
import { storage } from "../storage";
import { insertPartnerMessageSchema, insertPartnerAnnouncementSchema } from "@shared/schema";
import { z } from "zod";

export const partnerMessagingRouter = Router();

// Get messages for business
partnerMessagingRouter.get('/messages', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const messages = await partnerMessagingService.getMessagesByBusiness(businessEntity.id);
    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ message: "Failed to fetch messages" });
  }
});

// Get unread message count
partnerMessagingRouter.get('/messages/unread-count', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    const count = await partnerMessagingService.getUnreadCount(businessEntity.id);
    res.json({ count });
  } catch (error) {
    console.error("Error fetching unread count:", error);
    res.status(500).json({ message: "Failed to fetch unread count" });
  }
});

// Mark message as read
partnerMessagingRouter.patch('/messages/:id/read', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    if (!businessEntity) {
      return res.status(403).json({ message: "Business entity not found" });
    }

    // Get the message first to verify ownership
    const messages = await partnerMessagingService.getMessagesByBusiness(businessEntity.id);
    const messageExists = messages.find(m => m.id === req.params.id);
    
    if (!messageExists) {
      return res.status(404).json({ message: "Message not found or access denied" });
    }

    const message = await partnerMessagingService.markAsRead(req.params.id);
    res.json(message);
  } catch (error) {
    console.error("Error marking message as read:", error);
    res.status(500).json({ message: "Failed to mark message as read" });
  }
});

// Send message (admin only)
partnerMessagingRouter.post('/messages', isAuthenticated, isAdmin, async (req: any, res) => {
  try {
    const data = insertPartnerMessageSchema.parse({
      ...req.body,
      fromUserId: req.user.claims.sub
    });

    const message = await partnerMessagingService.sendMessage(data);
    res.status(201).json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid message data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to send message" });
  }
});

// Get active announcements
partnerMessagingRouter.get('/announcements', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const businessEntity = await storage.getBusinessEntityByUserId(userId);
    
    // Get tier if exists
    const tierQuery = req.query.tier as string | undefined;
    
    const announcements = await partnerMessagingService.getActiveAnnouncements(tierQuery);
    res.json(announcements);
  } catch (error) {
    console.error("Error fetching announcements:", error);
    res.status(500).json({ message: "Failed to fetch announcements" });
  }
});

// Create announcement (admin only)
partnerMessagingRouter.post('/announcements', isAuthenticated, isAdmin, async (req: any, res) => {
  try {
    const data = insertPartnerAnnouncementSchema.parse({
      ...req.body,
      createdBy: req.user.claims.sub
    });

    const announcement = await partnerMessagingService.createAnnouncement(data);
    res.status(201).json(announcement);
  } catch (error) {
    console.error("Error creating announcement:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid announcement data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to create announcement" });
  }
});

// Update announcement (admin only)
partnerMessagingRouter.patch('/announcements/:id', isAuthenticated, isAdmin, async (req: any, res) => {
  try {
    const data = insertPartnerAnnouncementSchema.partial().parse(req.body);
    const announcement = await partnerMessagingService.updateAnnouncement(req.params.id, data);
    res.json(announcement);
  } catch (error) {
    console.error("Error updating announcement:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid announcement data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to update announcement" });
  }
});

// Delete announcement (admin only)
partnerMessagingRouter.delete('/announcements/:id', isAuthenticated, isAdmin, async (req: any, res) => {
  try {
    await partnerMessagingService.deleteAnnouncement(req.params.id);
    res.json({ message: "Announcement deleted successfully" });
  } catch (error) {
    console.error("Error deleting announcement:", error);
    res.status(500).json({ message: "Failed to delete announcement" });
  }
});
