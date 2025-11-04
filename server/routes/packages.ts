import { Router } from "express";
import { packageService } from "../services/PackageService";
import { isAuthenticated } from "../replitAuth";
import { insertPackageFavoriteSchema } from "@shared/schema";
import { storage } from "../storage";
import { z } from "zod";

export const packagesRouter = Router();

// Get all packages
packagesRouter.get('/', async (req, res) => {
  try {
    const packages = await packageService.getPackages();
    res.json(packages);
  } catch (error) {
    console.error("Error fetching packages:", error);
    res.status(500).json({ message: "Failed to fetch packages" });
  }
});

// IMPORTANT: Specific routes must come BEFORE parameterized routes like /:id
// Get user's package favorites (authenticated)
packagesRouter.get('/favorites/user', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const favorites = await storage.getPackageFavoritesByUserId(userId);
    res.json(favorites);
  } catch (error) {
    console.error("Error fetching package favorites:", error);
    res.status(500).json({ message: "Failed to fetch favorites" });
  }
});

// Add package to favorites (authenticated)
packagesRouter.post('/favorites', isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const data = insertPackageFavoriteSchema.parse({
      ...req.body,
      userId,
    });
    
    const favorite = await storage.createPackageFavorite(data);
    res.status(201).json(favorite);
  } catch (error) {
    console.error("Error creating package favorite:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid favorite data", errors: error.errors });
    }
    res.status(500).json({ message: "Failed to create favorite" });
  }
});

// Remove package from favorites (authenticated)
packagesRouter.delete('/favorites/:id', isAuthenticated, async (req, res) => {
  try {
    await storage.deletePackageFavorite(req.params.id);
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting package favorite:", error);
    res.status(500).json({ message: "Failed to delete favorite" });
  }
});

// Get package by ID - MUST come AFTER all specific routes
packagesRouter.get('/:id', async (req, res) => {
  try {
    const pkg = await packageService.getPackageById(req.params.id);
    if (!pkg) {
      return res.status(404).json({ message: "Package not found" });
    }
    res.json(pkg);
  } catch (error) {
    console.error("Error fetching package:", error);
    res.status(500).json({ message: "Failed to fetch package" });
  }
});
