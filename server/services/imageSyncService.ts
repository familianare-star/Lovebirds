import { storage } from '../storage';
import { googlePlaces } from './googlePlaces';
import type { InsertActivity, Activity } from '@shared/schema';

export interface SyncResult {
  activityId: string;
  activityTitle: string;
  status: 'synced' | 'failed' | 'not_found' | 'skipped';
  message: string;
  photosAdded?: number;
}

export interface BatchSyncProgress {
  total: number;
  processed: number;
  synced: number;
  failed: number;
  notFound: number;
  skipped: number;
  results: SyncResult[];
}

const BATCH_SIZE = 25; // Process 25 activities at a time
const DELAY_BETWEEN_PHOTOS_MS = 250; // 250ms delay between photo downloads (4 photos/sec max)
const DELAY_BETWEEN_ACTIVITIES_MS = 500; // 500ms delay between activities
const DELAY_BETWEEN_BATCHES_MS = 2000; // 2 second delay between batches
const MAX_PHOTO_RETRIES = 2; // Retry failed photo downloads up to 2 times

/**
 * Delay helper for rate limiting
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Download image from URL and upload to object storage with retry logic
 */
async function downloadAndUploadImage(imageUrl: string, retryCount = 0): Promise<string | null> {
  try {
    // Fetch the image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }

    const buffer = await response.arrayBuffer();
    
    // Get upload URL from object storage
    const domain = process.env.REPLIT_DOMAINS?.split(',')[0] || 'http://localhost:5000';
    const uploadResponse = await fetch(`${domain}/api/objects/upload`, {
      method: 'POST',
    });
    
    if (!uploadResponse.ok) {
      throw new Error('Failed to get upload URL');
    }

    const { uploadURL } = await uploadResponse.json() as { uploadURL: string };

    // Upload the image
    const putResponse = await fetch(uploadURL, {
      method: 'PUT',
      body: Buffer.from(buffer),
      headers: {
        'Content-Type': response.headers.get('content-type') || 'image/jpeg',
      },
    });

    if (!putResponse.ok) {
      throw new Error('Failed to upload image to object storage');
    }

    // Register the image
    const registerResponse = await fetch(`${domain}/api/activity-images`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ imageURL: uploadURL }),
    });

    if (!registerResponse.ok) {
      throw new Error('Failed to register image');
    }

    const { objectPath } = await registerResponse.json() as { objectPath: string };
    return objectPath;
  } catch (err) {
    console.error(`[IMAGE SYNC] Error downloading/uploading image (attempt ${retryCount + 1}):`, err);
    
    // Retry logic
    if (retryCount < MAX_PHOTO_RETRIES) {
      await delay(1000 * (retryCount + 1)); // Exponential backoff
      return downloadAndUploadImage(imageUrl, retryCount + 1);
    }
    
    // Return null on final failure instead of throwing
    return null;
  }
}

/**
 * Safely update an activity with partial data
 */
async function safeUpdateActivity(activityId: string, partialUpdate: Partial<Activity>): Promise<void> {
  const currentActivity = await storage.getActivity(activityId);
  if (!currentActivity) {
    throw new Error('Activity not found');
  }

  // Merge partial update with current activity data
  const fullUpdate: InsertActivity = {
    title: partialUpdate.title ?? currentActivity.title,
    description: partialUpdate.description ?? currentActivity.description,
    categoryId: partialUpdate.categoryId ?? currentActivity.categoryId,
    city: partialUpdate.city ?? currentActivity.city ?? 'Unknown',
    state: partialUpdate.state ?? currentActivity.state ?? 'XX',
    street: partialUpdate.street ?? currentActivity.street ?? undefined,
    zipCode: partialUpdate.zipCode ?? currentActivity.zipCode ?? undefined,
    location: partialUpdate.location ?? currentActivity.location ?? undefined,
    latitude: partialUpdate.latitude ?? currentActivity.latitude ?? undefined,
    longitude: partialUpdate.longitude ?? currentActivity.longitude ?? undefined,
    website: partialUpdate.website ?? currentActivity.website ?? undefined,
    imageUrl: partialUpdate.imageUrl ?? currentActivity.imageUrl ?? undefined,
    imageUrls: partialUpdate.imageUrls ?? currentActivity.imageUrls ?? undefined,
    imageAttributions: partialUpdate.imageAttributions ?? currentActivity.imageAttributions ?? undefined,
    googlePlaceId: partialUpdate.googlePlaceId ?? currentActivity.googlePlaceId ?? undefined,
    imageSource: partialUpdate.imageSource ?? currentActivity.imageSource ?? undefined,
    syncStatus: partialUpdate.syncStatus ?? currentActivity.syncStatus ?? undefined,
    lastImageSyncAt: partialUpdate.lastImageSyncAt ?? currentActivity.lastImageSyncAt ?? undefined,
    priceRange: partialUpdate.priceRange ?? currentActivity.priceRange ?? undefined,
    timeOfDay: partialUpdate.timeOfDay ?? currentActivity.timeOfDay ?? undefined,
    duration: partialUpdate.duration ?? currentActivity.duration ?? undefined,
    featured: partialUpdate.featured ?? currentActivity.featured,
    featuredUntil: partialUpdate.featuredUntil ?? currentActivity.featuredUntil ?? undefined,
    isPaid: partialUpdate.isPaid ?? currentActivity.isPaid,
    price: partialUpdate.price ?? currentActivity.price ?? undefined,
    businessEntityId: partialUpdate.businessEntityId ?? currentActivity.businessEntityId ?? undefined,
    prospectBusinessId: partialUpdate.prospectBusinessId ?? currentActivity.prospectBusinessId ?? undefined,
    revenueSharePercent: partialUpdate.revenueSharePercent ?? currentActivity.revenueSharePercent ?? undefined,
    status: partialUpdate.status ?? currentActivity.status,
    submittedByUserId: partialUpdate.submittedByUserId ?? currentActivity.submittedByUserId ?? undefined,
    approvedByUserId: partialUpdate.approvedByUserId ?? currentActivity.approvedByUserId ?? undefined,
    publishedAt: partialUpdate.publishedAt ?? currentActivity.publishedAt ?? undefined,
  };

  await storage.updateActivity(activityId, fullUpdate);
}

/**
 * Sync images for a single activity
 */
async function syncActivityImages(activityId: string): Promise<SyncResult> {
  try {
    const activity = await storage.getActivity(activityId);
    
    if (!activity) {
      return {
        activityId,
        activityTitle: 'Unknown',
        status: 'failed',
        message: 'Activity not found',
      };
    }

    // Skip if no city/state (can't geocode)
    if (!activity.city || !activity.state) {
      await safeUpdateActivity(activityId, {
        syncStatus: 'skipped',
        lastImageSyncAt: new Date().toISOString(),
      });
      
      return {
        activityId,
        activityTitle: activity.title,
        status: 'skipped',
        message: 'Missing city/state - cannot search Google Places',
      };
    }

    // Build search query from activity data
    const addressParts = [];
    if (activity.street) addressParts.push(activity.street);
    addressParts.push(activity.city);
    addressParts.push(activity.state);
    if (activity.zipCode) addressParts.push(activity.zipCode);
    const address = addressParts.join(', ');
    
    console.log(`[IMAGE SYNC] Searching for: ${activity.title}, ${address}`);
    
    // Search for the place and get photos
    const result = await googlePlaces.searchAndGetPhotos(activity.title, address);
    
    if (!result) {
      await safeUpdateActivity(activityId, {
        syncStatus: 'not_found',
        lastImageSyncAt: new Date().toISOString(),
      });
      
      return {
        activityId,
        activityTitle: activity.title,
        status: 'not_found',
        message: 'Business not found on Google Places or no photos available',
      };
    }

    // Download and upload up to 7 photos
    const photosToFetch = result.photos.slice(0, 7);
    const newImageUrls: string[] = [];
    const newAttributions: string[] = [];

    for (let i = 0; i < photosToFetch.length; i++) {
      const photo = photosToFetch[i];
      
      try {
        // Get photo URL
        const photoUrl = googlePlaces.getPhotoUrl(photo.photoReference, 1600);
        
        // Download and upload with retry logic
        const objectPath = await downloadAndUploadImage(photoUrl);
        
        if (objectPath) {
          newImageUrls.push(objectPath);
          newAttributions.push(photo.attribution || '');
          console.log(`[IMAGE SYNC] Downloaded photo ${newImageUrls.length}/${photosToFetch.length} for ${activity.title}`);
        } else {
          console.warn(`[IMAGE SYNC] Failed to download photo ${i + 1} for ${activity.title} after retries`);
        }
      } catch (err) {
        console.error(`[IMAGE SYNC] Unexpected error downloading photo ${i + 1} for ${activity.title}:`, err);
      } finally {
        // Rate limiting: delay between photo downloads (in finally to ensure delays happen even on errors)
        if (i < photosToFetch.length - 1) {
          await delay(DELAY_BETWEEN_PHOTOS_MS);
        }
      }
    }

    if (newImageUrls.length === 0) {
      await safeUpdateActivity(activityId, {
        googlePlaceId: result.placeId,
        syncStatus: 'failed',
        lastImageSyncAt: new Date().toISOString(),
      });
      
      return {
        activityId,
        activityTitle: activity.title,
        status: 'failed',
        message: 'Failed to download any photos',
      };
    }

    // Update activity with new images
    await safeUpdateActivity(activityId, {
      imageUrls: newImageUrls,
      imageAttributions: newAttributions,
      googlePlaceId: result.placeId,
      imageSource: 'google_places',
      syncStatus: 'synced',
      lastImageSyncAt: new Date().toISOString(),
    });

    return {
      activityId,
      activityTitle: activity.title,
      status: 'synced',
      message: `Successfully synced ${newImageUrls.length} photo(s)`,
      photosAdded: newImageUrls.length,
    };
  } catch (err: any) {
    console.error(`[IMAGE SYNC] Unexpected error syncing activity ${activityId}:`, err);
    
    // Try to update sync status even on error
    try {
      await safeUpdateActivity(activityId, {
        syncStatus: 'failed',
        lastImageSyncAt: new Date().toISOString(),
      });
    } catch (updateErr) {
      console.error(`[IMAGE SYNC] Failed to update sync status for ${activityId}:`, updateErr);
    }
    
    return {
      activityId,
      activityTitle: 'Unknown',
      status: 'failed',
      message: err.message || 'Unknown error',
    };
  }
}

/**
 * Sync images for all activities in batches
 * Returns progress information
 */
export async function batchSyncActivityImages(
  onProgress?: (progress: BatchSyncProgress) => void
): Promise<BatchSyncProgress> {
  console.log('[IMAGE SYNC] Starting batch image sync...');
  
  // Get all activities
  const activities = await storage.getActivities();
  
  const progress: BatchSyncProgress = {
    total: activities.length,
    processed: 0,
    synced: 0,
    failed: 0,
    notFound: 0,
    skipped: 0,
    results: [],
  };

  // Process in batches
  for (let i = 0; i < activities.length; i += BATCH_SIZE) {
    const batch = activities.slice(i, Math.min(i + BATCH_SIZE, activities.length));
    
    console.log(`[IMAGE SYNC] Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(activities.length / BATCH_SIZE)}`);
    
    // Process each activity in the batch sequentially (to respect rate limits)
    for (const activity of batch) {
      try {
        const result = await syncActivityImages(activity.id);
        
        progress.results.push(result);
        progress.processed++;
        
        // Update counters
        switch (result.status) {
          case 'synced':
            progress.synced++;
            break;
          case 'failed':
            progress.failed++;
            break;
          case 'not_found':
            progress.notFound++;
            break;
          case 'skipped':
            progress.skipped++;
            break;
        }
        
        // Call progress callback if provided
        if (onProgress) {
          onProgress({ ...progress });
        }
      } catch (err) {
        console.error(`[IMAGE SYNC] Fatal error processing activity ${activity.id}:`, err);
        
        // Record failure and continue
        progress.results.push({
          activityId: activity.id,
          activityTitle: activity.title,
          status: 'failed',
          message: 'Fatal error during processing',
        });
        progress.processed++;
        progress.failed++;
        
        if (onProgress) {
          onProgress({ ...progress });
        }
      } finally {
        // Always delay between activities to respect rate limits, even on errors
        await delay(DELAY_BETWEEN_ACTIVITIES_MS);
      }
    }
    
    // Delay between batches
    if (i + BATCH_SIZE < activities.length) {
      console.log(`[IMAGE SYNC] Waiting ${DELAY_BETWEEN_BATCHES_MS}ms before next batch...`);
      await delay(DELAY_BETWEEN_BATCHES_MS);
    }
  }

  console.log('[IMAGE SYNC] Batch sync completed:', {
    total: progress.total,
    synced: progress.synced,
    failed: progress.failed,
    notFound: progress.notFound,
    skipped: progress.skipped,
  });

  return progress;
}

export const imageSyncService = {
  batchSyncActivityImages,
  syncActivityImages,
};
