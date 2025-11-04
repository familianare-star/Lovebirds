import { storage } from "../storage";
import type { Package } from "@shared/schema";

export class PackageService {
  /**
   * Get all packages with their included activities
   */
  async getPackages(): Promise<Package[]> {
    return await storage.getPackages();
  }

  /**
   * Get package by ID
   */
  async getPackageById(id: string): Promise<Package | undefined> {
    return await storage.getPackage(id);
  }

  /**
   * Check if a package is available for purchase
   */
  isPackageAvailable(pkg: Package): boolean {
    // Add any business logic for package availability
    // For now, all packages are available
    return true;
  }

  /**
   * Calculate package price (for future dynamic pricing)
   */
  getPackagePrice(pkg: Package): number {
    return pkg.price;
  }
}

export const packageService = new PackageService();
