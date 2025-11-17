import { storage } from '../storage';
import { googlePlaces } from './googlePlaces';
import type { InsertActivity } from '@shared/schema';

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
const DELAY_BETWEEN_REQUESTS_MS = 200; // 200ms delay between Google API calls
const DELAY_BETWEEN_BATCHES_MS = 2000; // 2 second delay between batches

/**
 * Delay helper for rate limiting
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Download image from URL and upload to object storage
 */
async function downloadAndUploadImage(imageUrl: string): Promise<string> {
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
    throw new Error('Failed to upload image');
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
}

/**
 * Sync images for a single activity
 */
async function syncActivityImages(activityId: string): Promise<SyncResult> {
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
    const partialUpdate: Partial<InsertActivity> = {
      syncStatus: 'skipped',
      lastImageSyncAt: new Date().toISOString(),
    };
    
    await storage.updateActivity(activityId, partialUpdate as InsertActivity);
    
    return {
      activityId,
      activityTitle: activity.title,
      status: 'skipped',
      message: 'Missing city/state - cannot search Google Places',
    };
  }

  try {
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
      const partialUpdate: Partial<InsertActivity> = {
        syncStatus: 'not_found',
        lastImageSyncAt: new Date().toISOString(),
      };
      
      await storage.updateActivity(activityId, partialUpdate as InsertActivity);
      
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

    for (const photo of photosToFetch) {
      try {
        // Get photo URL
        const photoUrl = googlePlaces.getPhotoUrl(photo.photoReference, 1600);
        
        // Add delay between photo downloads
        await delay(DELAY_BETWEEN_REQUESTS_MS);
        
        // Download and upload
        const objectPath = await downloadAndUploadImage(photoUrl);
        
        newImageUrls.push(objectPath);
        newAttributions.push(photo.attribution || '');
        
        console.log(`[IMAGE SYNC] Downloaded photo ${newImageUrls.length}/${photosToFetch.length} for ${activity.title}`);
      } catch (err) {
        console.error(`[IMAGE SYNC] Failed to download photo for ${activity.title}:`, err);
        // Continue with other photos
      }
    }

    if (newImageUrls.length === 0) {
      const partialUpdate: Partial<InsertActivity> = {
        googlePlaceId: result.placeId,
        syncStatus: 'failed',
        lastImageSyncAt: new Date().toISOString(),
      };
      
      await storage.updateActivity(activityId, partialUpdate as InsertActivity);
      
      return {
        activityId,
        activityTitle: activity.title,
        status: 'failed',
        message: 'Failed to download any photos',
      };
    }

    // Update activity with new images
    const partialUpdate: Partial<InsertActivity> = {
      imageUrls: newImageUrls,
      imageAttributions: newAttributions,
      googlePlaceId: result.placeId,
      imageSource: 'google_places',
      syncStatus: 'synced',
      lastImageSyncAt: new Date().toISOString(),
    };
    
    await storage.updateActivity(activityId, partialUpdate as InsertActivity);

    return {
      activityId,
      activityTitle: activity.title,
      status: 'synced',
      message: `Successfully synced ${newImageUrls.length} photo(s)`,
      photosAdded: newImageUrls.length,
    };
  } catch (err: any) {
    console.error(`[IMAGE SYNC] Error syncing ${activity.title}:`, err);
    
    const partialUpdate: Partial<InsertActivity> = {
      syncStatus: 'failed',
      lastImageSyncAt: new Date().toISOString(),
    };
    
    await storage.updateActivity(activityId, partialUpdate as InsertActivity);
    
    return {
      activityId,
      activityTitle: activity.title,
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
