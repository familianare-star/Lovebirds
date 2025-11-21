import { storage } from '../storage';
import { searchPlacesByText } from '../utils/googlePlaces';
import { getCategoryQueryMappings, TOP_50_US_CITIES } from '../config/placesIngestion';
import type { IngestionJob } from '@shared/schema';

interface WorkerStats {
  jobsProcessed: number;
  placesFound: number;
  errors: number;
}

const RATE_LIMIT_MS = 500; // 2 queries per second
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class IngestionWorker {
  private isRunning = false;
  private stats: WorkerStats = { jobsProcessed: 0, placesFound: 0, errors: 0 };

  async processJob(job: IngestionJob): Promise<void> {
    console.log(`[WORKER] Processing: ${job.cityName}, ${job.cityState} - ${job.categoryId}`);

    try {
      await storage.updateIngestionJob(job.id, { 
        status: 'processing', 
        startedAt: new Date().toISOString() 
      });

      const city = TOP_50_US_CITIES.find(c => c.name === job.cityName && c.state === job.cityState);
      if (!city) throw new Error(`City not found: ${job.cityName}, ${job.cityState}`);

      const categories = await storage.getCategories();
      const categoryMapping = getCategoryQueryMappings(categories).find(m => m.categoryId === job.categoryId);
      if (!categoryMapping) throw new Error(`No mapping for category ${job.categoryId}`);

      let successCount = 0;
      let failureCount = 0;
      const uniquePlaceIds = new Set<string>(); // Track unique places for accurate reporting

      for (let i = 0; i < categoryMapping.searchQueries.length; i++) {
        const query = `${categoryMapping.searchQueries[i]} in ${city.name}, ${city.state}`;
        
        try {
          const places = await searchPlacesByText({
            query,
            latitude: city.latitude,
            longitude: city.longitude,
            maxResults: 10,
          });

          for (const place of places) {
            uniquePlaceIds.add(place.id); // Track all unique places found
            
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
                status: 'pending',
              });
              successCount++;
            } catch (error) {
              // Silently skip duplicates (handled by unique constraint)
              if ((error as any)?.code !== '23505') {
                failureCount++;
              }
            }
          }
        } catch (error) {
          failureCount++;
        }

        if (i < categoryMapping.searchQueries.length - 1) await sleep(RATE_LIMIT_MS);
      }

      await storage.updateIngestionJob(job.id, {
        status: 'completed',
        completedAt: new Date().toISOString(),
        totalResults: uniquePlaceIds.size, // Accurate count of unique places found
        successCount,
        failureCount,
      });

      console.log(`[WORKER] ✅ Completed: ${successCount} places, ${failureCount} errors`);
      this.stats.jobsProcessed++;
      this.stats.placesFound += successCount;

    } catch (error) {
      console.error(`[WORKER] ❌ Failed:`, error instanceof Error ? error.message : String(error));
      
      await storage.updateIngestionJob(job.id, {
        status: 'failed',
        completedAt: new Date().toISOString(),
        errorMessage: error instanceof Error ? error.message : String(error),
        retryCount: (job.retryCount || 0) + 1,
      });

      this.stats.errors++;
    }
  }

  async processPendingJobs(maxJobs?: number): Promise<WorkerStats> {
    if (this.isRunning) throw new Error('Worker already running');

    this.isRunning = true;
    this.stats = { jobsProcessed: 0, placesFound: 0, errors: 0 };

    try {
      const pendingJobs = await storage.getIngestionJobsByStatus('pending');
      const jobsToProcess = maxJobs ? pendingJobs.slice(0, maxJobs) : pendingJobs;
      
      console.log(`[WORKER] Processing ${jobsToProcess.length} of ${pendingJobs.length} pending jobs`);

      for (const job of jobsToProcess) {
        await this.processJob(job);
      }

      console.log(`[WORKER] ✅ Done: ${this.stats.jobsProcessed} jobs, ${this.stats.placesFound} places, ${this.stats.errors} errors`);
      return this.stats;
    } finally {
      this.isRunning = false;
    }
  }

  async retryFailedJobs(maxRetries: number = 3): Promise<WorkerStats> {
    const failedJobs = await storage.getIngestionJobsByStatus('failed');
    const retriableJobs = failedJobs.filter(j => (j.retryCount || 0) < maxRetries);
    
    console.log(`[WORKER] Retrying ${retriableJobs.length} failed jobs`);

    for (const job of retriableJobs) {
      await storage.updateIngestionJob(job.id, { status: 'pending', errorMessage: null });
    }

    return await this.processPendingJobs(retriableJobs.length);
  }

  getStats() { return { ...this.stats }; }
  isWorkerRunning() { return this.isRunning; }
}

export const ingestionWorker = new IngestionWorker();
