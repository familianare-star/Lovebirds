import { storage } from '../storage';
import { searchPlacesByText } from '../utils/googlePlaces';
import { getCategoryQueryMappings, TOP_50_US_CITIES } from '../config/placesIngestion';
import type { IngestionJob } from '@shared/schema';

interface WorkerStats {
  jobsProcessed: number;
  placesFound: number;
  errors: number;
}

// Rate limiting: 2 queries per second = 500ms between requests
const RATE_LIMIT_MS = 500;

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export class IngestionWorker {
  private isRunning = false;
  private stats: WorkerStats = {
    jobsProcessed: 0,
    placesFound: 0,
    errors: 0,
  };

  /**
   * Process a single ingestion job
   */
  async processJob(job: IngestionJob): Promise<void> {
    console.log(`[WORKER] Processing job ${job.id} - ${job.cityName}, ${job.cityState}`);

    try {
      // Mark job as processing
      await storage.updateIngestionJob(job.id, {
        status: 'processing',
        startedAt: new Date().toISOString(),
      });

      // Find city coordinates
      const city = TOP_50_US_CITIES.find(c => c.name === job.cityName && c.state === job.cityState);
      if (!city) {
        throw new Error(`City not found in configuration: ${job.cityName}, ${job.cityState}`);
      }

      // Get all categories to find query mappings
      const categories = await storage.getCategories();
      const queryMappings = getCategoryQueryMappings(categories);
      const categoryMapping = queryMappings.find(m => m.categoryId === job.categoryId);

      if (!categoryMapping) {
        throw new Error(`No query mapping found for category ${job.categoryId}`);
      }

      console.log(`[WORKER] Using ${categoryMapping.searchQueries.length} search queries for ${categoryMapping.categoryName}`);

      let successCount = 0;
      let failureCount = 0;
      const allPlaceIds = new Set<string>();

      // Execute each search query for this job (with rate limiting)
      for (let i = 0; i < categoryMapping.searchQueries.length; i++) {
        const query = categoryMapping.searchQueries[i];
        const searchQuery = `${query} in ${city.name}, ${city.state}`;
        console.log(`[WORKER] Searching: "${searchQuery}"`);

        try {
          const places = await searchPlacesByText({
            query: searchQuery,
            latitude: city.latitude,
            longitude: city.longitude,
            maxResults: 10, // Get top 10 per query
          });

          console.log(`[WORKER] Found ${places.length} places for query "${searchQuery}"`);

          // Save each place result
          for (const place of places) {
            // Skip if we've already seen this place in this job
            if (allPlaceIds.has(place.id)) {
              console.log(`[WORKER] Skipping duplicate place: ${place.displayName} (${place.id})`);
              continue;
            }

            allPlaceIds.add(place.id);

            try {
              await storage.createIngestionResult({
                jobId: job.id,
                placeId: place.id,
                placeName: place.displayName,
                formattedAddress: place.formattedAddress,
                latitude: place.location?.latitude,
                longitude: place.location?.longitude,
                websiteUrl: place.websiteUri,
                phoneNumber: place.internationalPhoneNumber,
                rating: place.rating,
                userRatingCount: place.userRatingCount,
                photoUrls: place.photos?.map(p => 
                  `https://places.googleapis.com/v1/${p.name}/media?maxWidthPx=800&key=${process.env.GOOGLE_PLACES_API_KEY}`
                ) || [],
                placeTypes: place.types,
                editorialSummary: place.editorialSummary?.text,
                status: 'pending', // Pending conversion to activity
              });

              successCount++;
            } catch (error) {
              // Check if it's a duplicate place_id error (Postgres unique constraint violation)
              const isDuplicate = 
                (error as any)?.code === '23505' || // Postgres unique violation error code
                (error instanceof Error && error.message.toLowerCase().includes('duplicate')) ||
                (error instanceof Error && error.message.toLowerCase().includes('unique constraint'));
              
              if (isDuplicate) {
                console.log(`[WORKER] Place already exists in results (duplicate), skipping...`);
                // Don't count duplicates as failures - they're expected
                continue;
              }
              
              // Unexpected error - count as failure
              console.error(`[WORKER] Error saving place result:`, error);
              failureCount++;
            }
          }
        } catch (error) {
          console.error(`[WORKER] Error searching for "${searchQuery}":`, error);
          failureCount++;
        } finally {
          // Rate limiting: always wait 500ms before next request (2 QPS), even if this request failed
          if (i < categoryMapping.searchQueries.length - 1) {
            await sleep(RATE_LIMIT_MS);
          }
        }
      }

      // Mark job as completed
      await storage.updateIngestionJob(job.id, {
        status: 'completed',
        completedAt: new Date().toISOString(),
        totalResults: allPlaceIds.size,
        successCount,
        failureCount,
      });

      console.log(`[WORKER] ✅ Job ${job.id} completed - ${successCount} places saved, ${failureCount} failures`);
      this.stats.jobsProcessed++;
      this.stats.placesFound += successCount;

    } catch (error) {
      console.error(`[WORKER] ❌ Job ${job.id} failed:`, error);
      
      // Mark job as failed
      await storage.updateIngestionJob(job.id, {
        status: 'failed',
        completedAt: new Date().toISOString(),
        errorMessage: error instanceof Error ? error.message : String(error),
        retryCount: (job.retryCount || 0) + 1,
      });

      this.stats.errors++;
    }
  }

  /**
   * Process all pending jobs (one at a time to respect rate limits)
   */
  async processPendingJobs(maxJobs?: number): Promise<WorkerStats> {
    if (this.isRunning) {
      throw new Error('Worker is already running');
    }

    this.isRunning = true;
    this.stats = { jobsProcessed: 0, placesFound: 0, errors: 0 };

    try {
      console.log('[WORKER] Starting ingestion worker...');
      
      const pendingJobs = await storage.getIngestionJobsByStatus('pending');
      const jobsToProcess = maxJobs ? pendingJobs.slice(0, maxJobs) : pendingJobs;
      
      console.log(`[WORKER] Found ${pendingJobs.length} pending jobs, processing ${jobsToProcess.length}`);

      // Process jobs sequentially to respect rate limits
      for (const job of jobsToProcess) {
        await this.processJob(job);
      }

      console.log('[WORKER] ✅ Worker completed');
      console.log(`[WORKER] Stats: ${this.stats.jobsProcessed} jobs, ${this.stats.placesFound} places, ${this.stats.errors} errors`);

      return this.stats;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Retry failed jobs (with retry count < 3)
   */
  async retryFailedJobs(maxRetries: number = 3): Promise<WorkerStats> {
    console.log('[WORKER] Retrying failed jobs...');
    
    const failedJobs = await storage.getIngestionJobsByStatus('failed');
    const retriableJobs = failedJobs.filter(j => (j.retryCount || 0) < maxRetries);
    
    console.log(`[WORKER] Found ${retriableJobs.length} retriable jobs (out of ${failedJobs.length} failed)`);

    // Reset status to pending for retry
    for (const job of retriableJobs) {
      await storage.updateIngestionJob(job.id, {
        status: 'pending',
        errorMessage: null,
      });
    }

    // Process the retried jobs
    return await this.processPendingJobs(retriableJobs.length);
  }

  getStats(): WorkerStats {
    return { ...this.stats };
  }

  isWorkerRunning(): boolean {
    return this.isRunning;
  }
}

export const ingestionWorker = new IngestionWorker();
