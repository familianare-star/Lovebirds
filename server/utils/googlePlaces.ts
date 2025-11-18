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
 * Get the first photo URL for a place
 */
export async function getPlacePhotoUrl(placeId: string, maxWidth: number = 800): Promise<string | null> {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn('GOOGLE_PLACES_API_KEY not configured');
    return null;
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
      return null;
    }

    // Get the first photo's resource name
    const firstPhoto = photos[0];
    const photoName = firstPhoto.name; // e.g., "places/ChIJ.../photos/ABC..."

    // Construct the photo URL
    const photoUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidth}&key=${GOOGLE_PLACES_API_KEY}`;

    return photoUrl;
  } catch (error) {
    console.error(`Error fetching photo for place ${placeId}:`, error);
    return null;
  }
}

/**
 * Get business photo by name and address
 */
export async function getBusinessPhoto(businessName: string, address: string): Promise<string | null> {
  const placeId = await searchPlace(businessName, address);
  if (!placeId) {
    return null;
  }

  return await getPlacePhotoUrl(placeId);
}
