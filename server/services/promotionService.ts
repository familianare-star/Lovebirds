import { storage } from '../storage';
import type { IngestionResult, IngestionJob } from '@shared/schema';

interface PromotionStats {
  processed: number;
  imported: number;
  skipped: number;
  errors: number;
}

export class PromotionService {
  private isPromoting: boolean = false;

  /**
   * Check if a promotion is currently in progress
   */
  isPromotionRunning(): boolean {
    return this.isPromoting;
  }

  /**
   * Get fallback image URL based on category when Google doesn't provide photos
   */
  private getFallbackImageUrl(categoryName: string): string {
    // High-quality Unsplash images (public CDN, no API key needed)
    const fallbackImages: Record<string, string> = {
      'Adventurous': 'https://images.unsplash.com/photo-1533587851505-d119e13fa0d7?w=800&h=600&fit=crop',
      'Romantic': 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=800&h=600&fit=crop',
      'Foodie': 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&h=600&fit=crop',
      'Cultural': 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?w=800&h=600&fit=crop',
      'Relaxing': 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
      'Social': 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&h=600&fit=crop',
    };

    return fallbackImages[categoryName] || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&h=600&fit=crop';
  }

  /**
   * Truncate a string to a maximum length, ensuring it doesn't exceed database field limits
   */
  private truncate(value: string | null | undefined, maxLength: number): string | undefined {
    if (!value) return undefined;
    return value.length > maxLength ? value.substring(0, maxLength) : value;
  }

  /**
   * Parse city and state from formatted address
   * Example: "123 Main St, San Francisco, CA 94102, USA" → { city: "San Francisco", state: "CA" }
   */
  private parseCityState(formattedAddress: string | null): { city: string | null; state: string | null } {
    if (!formattedAddress) return { city: null, state: null };

    const parts = formattedAddress.split(',').map(p => p.trim());
    
    // Typically: [street], [city], [state zip], [country]
    if (parts.length >= 3) {
      const city = parts[parts.length - 3];
      const stateZip = parts[parts.length - 2];
      const stateMatch = stateZip.match(/^([A-Z]{2})/); // Extract 2-letter state code
      
      return {
        city: city || null,
        state: stateMatch ? stateMatch[1] : null,
      };
    }
    
    return { city: null, state: null };
  }

  /**
   * Generate a description from place data
   */
  private generateDescription(result: IngestionResult, categoryName: string): string {
    if (result.editorialSummary) {
      return result.editorialSummary;
    }

    // Fallback: generate basic description
    const parts: string[] = [];
    
    parts.push(`Discover ${result.placeName}, a ${categoryName.toLowerCase()} experience in ${result.formattedAddress || 'your area'}.`);
    
    if (result.rating && result.userRatingCount) {
      parts.push(`Rated ${result.rating}/5 by ${result.userRatingCount} visitors.`);
    }
    
    return parts.join(' ');
  }

  /**
   * Promote a single ingestion result to an activity AND create a prospect business
   */
  async promoteResult(result: IngestionResult, job: IngestionJob | null): Promise<{ success: boolean; reason?: string }> {
    try {
      // Skip if already imported
      if (result.status === 'imported') {
        return { success: false, reason: 'already_imported' };
      }

      // Handle missing job (deleted or not found)
      if (!job) {
        await storage.updateIngestionResult(result.id, {
          status: 'skipped',
          skipReason: this.truncate('Associated ingestion job not found or was deleted', 500),
        });
        return { success: false, reason: 'job_not_found' };
      }

      // Validate required fields
      if (!result.placeName || !result.latitude || !result.longitude) {
        await storage.updateIngestionResult(result.id, {
          status: 'skipped',
          skipReason: 'Missing required fields (name, latitude, or longitude)',
        });
        return { success: false, reason: 'missing_required_fields' };
      }

      // Get category for description generation
      const category = await storage.getCategory(job.categoryId);
      if (!category) {
        await storage.updateIngestionResult(result.id, {
          status: 'skipped',
          skipReason: this.truncate(`Category ${job.categoryId} not found`, 500),
        });
        return { success: false, reason: 'category_not_found' };
      }

      // Parse city/state from address
      const { city, state } = this.parseCityState(result.formattedAddress);

      // Prepare truncated fields to fit database schema limits
      const title = this.truncate(result.placeName, 200); // varchar(200)
      const location = this.truncate(result.formattedAddress || `${city}, ${state}`, 200); // varchar(200)
      const website = this.truncate(result.websiteUrl, 500); // varchar(500)
      const truncatedCity = this.truncate(city, 100); // varchar(100)
      
      // Handle images: use Google photos if available, otherwise fallback to category-based image
      let imageUrl: string | undefined;
      let imageUrls: string[];
      
      if (result.photoUrls && result.photoUrls.length > 0) {
        // Google provided photos - use them
        imageUrl = this.truncate(result.photoUrls[0], 500);
        imageUrls = result.photoUrls.map(url => this.truncate(url, 500)).filter((url): url is string => !!url);
      } else {
        // No Google photos - use category fallback
        const fallbackUrl = this.getFallbackImageUrl(category.name);
        imageUrl = fallbackUrl;
        imageUrls = [fallbackUrl];
        console.log(`[PROMOTION] 🖼️  Using fallback image for ${result.placeName} (category: ${category.name})`);
      }

      // PROSPECT CREATION: Check if we should create a prospect business
      let prospectId: string | undefined = undefined;
      
      if (website && result.placeId) {
        // Check if prospect already exists by website (deduplication)
        const existingProspect = await storage.getProspectByWebsite(website);
        
        if (existingProspect) {
          // Use existing prospect
          prospectId = existingProspect.id;
          console.log(`[PROMOTION] 📎 Using existing prospect: ${existingProspect.businessName}`);
        } else {
          // Create new prospect business
          const googleMapsUrl = `https://www.google.com/maps/place/?q=place_id:${result.placeId}`;
          const prospect = await storage.createProspectFromIngestion({
            businessName: title || 'Untitled Business',
            categoryId: job.categoryId,
            address: location || null,
            website: website,
            imageUrl: imageUrl || null,
            sourceUrl: googleMapsUrl,
            notes: `Imported from Google Places (ID: ${result.placeId})\nIngestion Result: ${result.id}`,
          });
          
          prospectId = prospect.id;
          console.log(`[PROMOTION] 🏢 Created prospect: ${prospect.businessName} (${prospect.id})`);
        }
      }

      // Create activity with prospect link (if created)
      const activity = await storage.createActivity({
        title: title || 'Untitled', // Fallback for truncated empty strings
        description: this.generateDescription(result, category.name),
        categoryId: job.categoryId,
        location: location || 'Location unknown',
        city: truncatedCity || undefined,
        state: state,
        latitude: result.latitude,
        longitude: result.longitude,
        website: website,
        imageUrl: imageUrl,
        imageUrls: imageUrls,
        prospectBusinessId: prospectId, // Link to prospect
        featured: false,
        isPaid: false,
        status: 'approved',
        publishedAt: new Date().toISOString(),
      });

      // Update ingestion result
      await storage.updateIngestionResult(result.id, {
        status: 'imported',
        activityId: activity.id,
      });

      console.log(`[PROMOTION] ✅ Promoted: ${result.placeName} → Activity ${activity.id}${prospectId ? ` + Prospect ${prospectId}` : ''}`);
      return { success: true };

    } catch (error) {
      console.error(`[PROMOTION] ❌ Error promoting result ${result.id}:`, error);
      
      // Check for duplicate activity (PostgreSQL unique constraint violation)
      const isDuplicate = error && typeof error === 'object' && 'code' in error && error.code === '23505';
      
      if (isDuplicate) {
        await storage.updateIngestionResult(result.id, {
          status: 'duplicate',
          skipReason: this.truncate('Activity already exists (duplicate title/location)', 500),
        });
        return { success: false, reason: 'duplicate' };
      }
      
      // Truncate error message to fit skipReason column (assume 500 char limit)
      const errorMessage = error instanceof Error ? error.message : String(error);
      const truncatedError = this.truncate(`Error: ${errorMessage}`, 500);
      
      await storage.updateIngestionResult(result.id, {
        status: 'skipped',
        skipReason: truncatedError || 'Unknown error',
      });
      return { success: false, reason: 'error' };
    }
  }

  /**
   * Promote all pending ingestion results to activities
   */
  async promoteAllPending(limit?: number): Promise<PromotionStats> {
    // Check if promotion is already running
    if (this.isPromoting) {
      const error = new Error('Promotion is already in progress. Please wait for the current promotion to complete.');
      (error as any).code = 'PROMOTION_IN_PROGRESS';
      throw error;
    }

    // Acquire lock
    this.isPromoting = true;
    console.log('[PROMOTION] 🔒 Lock acquired - starting bulk promotion...');

    const stats: PromotionStats = {
      processed: 0,
      imported: 0,
      skipped: 0,
      errors: 0,
    };

    try {
      // Get pending results
      const pendingResults = await storage.getIngestionResultsByStatus('pending', limit);
      console.log(`[PROMOTION] Found ${pendingResults.length} pending results to process`);

      // Process each result
      for (const result of pendingResults) {
        stats.processed++;

        // Get the job to access category info
        const job = await storage.getIngestionJob(result.jobId);
        if (!job) {
          stats.errors++;
          console.error(`[PROMOTION] Job not found for result ${result.id}`);
          continue;
        }

        const outcome = await this.promoteResult(result, job);
        
        if (outcome.success) {
          stats.imported++;
        } else if (outcome.reason === 'already_imported') {
          // Don't count as skipped
        } else {
          stats.skipped++;
        }
      }

      console.log('[PROMOTION] ✅ Promotion complete:', stats);
      return stats;

    } catch (error) {
      console.error('[PROMOTION] ❌ Bulk promotion failed:', error);
      throw error;
    } finally {
      // Always release lock
      this.isPromoting = false;
      console.log('[PROMOTION] 🔓 Lock released');
    }
  }

  /**
   * Get promotion statistics
   */
  async getPromotionStats(): Promise<{
    totalResults: number;
    pending: number;
    imported: number;
    skipped: number;
    duplicate: number;
  }> {
    const [total, pending, imported, skipped, duplicate] = await Promise.all([
      storage.countIngestionResultsByStatus(null), // All results
      storage.countIngestionResultsByStatus('pending'),
      storage.countIngestionResultsByStatus('imported'),
      storage.countIngestionResultsByStatus('skipped'),
      storage.countIngestionResultsByStatus('duplicate'),
    ]);

    return {
      totalResults: total,
      pending,
      imported,
      skipped,
      duplicate,
    };
  }
}

export const promotionService = new PromotionService();
