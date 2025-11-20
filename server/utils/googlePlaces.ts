import axios, { AxiosError } from 'axios';

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

interface PlacePhoto {
  name: string;
  widthPx: number;
  heightPx: number;
}

interface PlaceSearchResult {
  places: Array<{
    id: string;
    displayName?: { text: string };
    photos?: PlacePhoto[];
  }>;
}

// Enhanced place details for ingestion
export interface PlaceDetails {
  id: string;
  displayName: string;
  formattedAddress?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  websiteUri?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  photos?: PlacePhoto[];
  types?: string[];
  editorialSummary?: { text: string };
}

interface TextSearchOptions {
  query: string;
  latitude: number;
  longitude: number;
  radiusMeters?: number;
  maxResults?: number;
}

// Rate limiting configuration
const RATE_LIMIT = {
  requestsPerSecond: 10, // Google Places allows more, but we'll be conservative
  retryAttempts: 3,
  retryDelayMs: 1000,
};

/**
 * Search for a place by business name and address
 */
export async function searchPlace(businessName: string, address: string): Promise<string | null> {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn('GOOGLE_PLACES_API_KEY not configured');
    return null;
  }

  try {
    const query = `${businessName}, ${address}`;
    const response = await axios.post<PlaceSearchResult>(
      'https://places.googleapis.com/v1/places:searchText',
      {
        textQuery: query,
        maxResultCount: 1,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
          'X-Goog-FieldMask': 'places.id,places.displayName,places.photos',
        },
      }
    );

    const place = response.data.places?.[0];
    return place?.id || null;
  } catch (error) {
    console.error(`Error searching for place "${businessName}":`, error);
    return null;
  }
}

/**
 * Get up to 3 photo URLs for a place
 */
export async function getPlacePhotoUrls(placeId: string, maxWidth: number = 800, maxPhotos: number = 3): Promise<string[]> {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn('GOOGLE_PLACES_API_KEY not configured');
    return [];
  }

  try {
    // First, get the place details to get photo names
    const detailsResponse = await axios.get(
      `https://places.googleapis.com/v1/places/${placeId}`,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
          'X-Goog-FieldMask': 'photos',
        },
      }
    );

    const photos = detailsResponse.data.photos;
    if (!photos || photos.length === 0) {
      return [];
    }

    // Get up to maxPhotos photo URLs
    const photoUrls: string[] = [];
    const photosToFetch = Math.min(photos.length, maxPhotos);
    
    for (let i = 0; i < photosToFetch; i++) {
      const photo = photos[i];
      const photoName = photo.name; // e.g., "places/ChIJ.../photos/ABC..."
      const photoUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidth}&key=${GOOGLE_PLACES_API_KEY}`;
      photoUrls.push(photoUrl);
    }

    return photoUrls;
  } catch (error) {
    console.error(`Error fetching photos for place ${placeId}:`, error);
    return [];
  }
}

/**
 * Get the first photo URL for a place (backwards compatibility)
 */
export async function getPlacePhotoUrl(placeId: string, maxWidth: number = 800): Promise<string | null> {
  const urls = await getPlacePhotoUrls(placeId, maxWidth, 1);
  return urls[0] || null;
}

/**
 * Get business photo by name and address (backwards compatibility)
 */
export async function getBusinessPhoto(businessName: string, address: string): Promise<string | null> {
  const placeId = await searchPlace(businessName, address);
  if (!placeId) {
    return null;
  }

  return await getPlacePhotoUrl(placeId);
}

/**
 * Get multiple business photos by name and address
 */
export async function getBusinessPhotos(businessName: string, address: string, maxPhotos: number = 3): Promise<string[]> {
  const placeId = await searchPlace(businessName, address);
  if (!placeId) {
    return [];
  }

  return await getPlacePhotoUrls(placeId, 800, maxPhotos);
}

/**
 * Sleep utility for rate limiting
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry wrapper with exponential backoff
 */
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = RATE_LIMIT.retryAttempts,
  baseDelay: number = RATE_LIMIT.retryDelayMs
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      // Check if it's a rate limit error (429) or server error (5xx)
      const axiosError = error as AxiosError;
      const status = axiosError.response?.status;
      
      if (status === 429 || (status && status >= 500)) {
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(`[Google Places] Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms (status: ${status})`);
        await sleep(delay);
        continue;
      }
      
      // If it's not a retryable error, throw immediately
      throw error;
    }
  }
  
  throw lastError || new Error('Max retries exceeded');
}

/**
 * Search for places using text query with location bias
 */
export async function searchPlacesByText(options: TextSearchOptions): Promise<PlaceDetails[]> {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn('GOOGLE_PLACES_API_KEY not configured');
    return [];
  }

  const { query, latitude, longitude, radiusMeters = 25000, maxResults = 10 } = options;

  try {
    const response = await retryWithBackoff(async () => {
      return await axios.post(
        'https://places.googleapis.com/v1/places:searchText',
        {
          textQuery: query,
          maxResultCount: maxResults,
          locationBias: {
            circle: {
              center: {
                latitude,
                longitude,
              },
              radius: radiusMeters,
            },
          },
          languageCode: 'en',
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': GOOGLE_PLACES_API_KEY,
            'X-Goog-FieldMask': [
              'places.id',
              'places.displayName',
              'places.formattedAddress',
              'places.location',
              'places.websiteUri',
              'places.internationalPhoneNumber',
              'places.rating',
              'places.userRatingCount',
              'places.photos',
              'places.types',
              'places.editorialSummary',
            ].join(','),
          },
        }
      );
    });

    const places = response.data.places || [];
    
    return places.map((place: any) => ({
      id: place.id,
      displayName: place.displayName?.text || '',
      formattedAddress: place.formattedAddress,
      location: place.location,
      websiteUri: place.websiteUri,
      internationalPhoneNumber: place.internationalPhoneNumber,
      rating: place.rating,
      userRatingCount: place.userRatingCount,
      photos: place.photos,
      types: place.types,
      editorialSummary: place.editorialSummary,
    }));
  } catch (error) {
    const axiosError = error as AxiosError;
    console.error(`[Google Places] Error searching for "${query}":`, {
      status: axiosError.response?.status,
      message: axiosError.message,
    });
    return [];
  }
}

/**
 * Get photo URLs from a place with photos
 */
export function getPhotoUrlsFromPlace(place: PlaceDetails, maxWidth: number = 800, maxPhotos: number = 3): string[] {
  if (!GOOGLE_PLACES_API_KEY || !place.photos || place.photos.length === 0) {
    return [];
  }

  const photoUrls: string[] = [];
  const photosToFetch = Math.min(place.photos.length, maxPhotos);
  
  for (let i = 0; i < photosToFetch; i++) {
    const photo = place.photos[i];
    const photoName = photo.name;
    const photoUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidth}&key=${GOOGLE_PLACES_API_KEY}`;
    photoUrls.push(photoUrl);
  }

  return photoUrls;
}

/**
 * Rate-limited batch search - searches multiple queries sequentially with rate limiting
 */
export async function batchSearchPlaces(
  queries: string[],
  latitude: number,
  longitude: number,
  maxResultsPerQuery: number = 10
): Promise<Map<string, PlaceDetails[]>> {
  const results = new Map<string, PlaceDetails[]>();
  const delayBetweenRequests = 1000 / RATE_LIMIT.requestsPerSecond;

  for (const query of queries) {
    console.log(`[Google Places] Searching: "${query}"`);
    
    const places = await searchPlacesByText({
      query,
      latitude,
      longitude,
      maxResults: maxResultsPerQuery,
    });
    
    results.set(query, places);
    
    // Rate limit: wait before next request
    if (queries.indexOf(query) < queries.length - 1) {
      await sleep(delayBetweenRequests);
    }
  }

  return results;
}
