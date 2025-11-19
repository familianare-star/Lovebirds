import axios from 'axios';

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
