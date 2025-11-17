import memoize from 'memoizee';

interface PlacePhoto {
  photoReference: string;
  width: number;
  height: number;
  htmlAttributions: string[];
}

interface PlaceDetails {
  placeId: string;
  name: string;
  formattedAddress: string;
  photos: PlacePhoto[];
}

interface PlaceSearchResult {
  placeId: string;
  name: string;
  formattedAddress: string;
}

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const PLACES_API_BASE = 'https://maps.googleapis.com/maps/api/place';

class GooglePlacesService {
  private isEnabled(): boolean {
    return !!GOOGLE_PLACES_API_KEY;
  }

  private async fetchWithErrorHandling(url: string): Promise<any> {
    if (!this.isEnabled()) {
      throw new Error('Google Places API key not configured');
    }

    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'REQUEST_DENIED') {
      throw new Error(`Google Places API error: ${data.error_message || 'Request denied'}`);
    }

    if (data.status === 'ZERO_RESULTS') {
      return null;
    }

    if (data.status !== 'OK') {
      throw new Error(`Google Places API error: ${data.status}`);
    }

    return data;
  }

  async findPlace(query: string): Promise<PlaceSearchResult | null> {
    const url = `${PLACES_API_BASE}/findplacefromtext/json?input=${encodeURIComponent(query)}&inputtype=textquery&fields=place_id,name,formatted_address&key=${GOOGLE_PLACES_API_KEY}`;
    
    const data = await this.fetchWithErrorHandling(url);
    
    if (!data || !data.candidates || data.candidates.length === 0) {
      return null;
    }

    const candidate = data.candidates[0];
    return {
      placeId: candidate.place_id,
      name: candidate.name,
      formattedAddress: candidate.formatted_address,
    };
  }

  async getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
    const url = `${PLACES_API_BASE}/details/json?place_id=${placeId}&fields=place_id,name,formatted_address,photos&key=${GOOGLE_PLACES_API_KEY}`;
    
    const data = await this.fetchWithErrorHandling(url);
    
    if (!data || !data.result) {
      return null;
    }

    const result = data.result;
    const photos: PlacePhoto[] = (result.photos || []).map((photo: any) => ({
      photoReference: photo.photo_reference,
      width: photo.width,
      height: photo.height,
      htmlAttributions: photo.html_attributions || [],
    }));

    return {
      placeId: result.place_id,
      name: result.name,
      formattedAddress: result.formatted_address,
      photos,
    };
  }

  getPhotoUrl(photoReference: string, maxWidth: number = 800): string {
    return `${PLACES_API_BASE}/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${GOOGLE_PLACES_API_KEY}`;
  }

  async downloadPhoto(photoReference: string, maxWidth: number = 800): Promise<Buffer> {
    if (!this.isEnabled()) {
      throw new Error('Google Places API key not configured');
    }

    const url = this.getPhotoUrl(photoReference, maxWidth);
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to download photo: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  async searchAndGetPhotos(activityTitle: string, address: string): Promise<{
    placeId: string;
    photos: Array<{
      photoReference: string;
      attribution: string;
      width: number;
      height: number;
    }>;
  } | null> {
    const query = `${activityTitle}, ${address}`;
    
    const placeResult = await this.findPlace(query);
    if (!placeResult) {
      return null;
    }

    const details = await this.getPlaceDetails(placeResult.placeId);
    if (!details || !details.photos || details.photos.length === 0) {
      return null;
    }

    return {
      placeId: details.placeId,
      photos: details.photos.map(photo => ({
        photoReference: photo.photoReference,
        attribution: photo.htmlAttributions.join(' '),
        width: photo.width,
        height: photo.height,
      })),
    };
  }
}

// Create memoized instance with 1 hour cache
const googlePlacesService = new GooglePlacesService();

// Memoize the searchAndGetPhotos method with 1 hour TTL
const memoizedSearchAndGetPhotos = memoize(
  (activityTitle: string, address: string) => 
    googlePlacesService.searchAndGetPhotos(activityTitle, address),
  {
    maxAge: 60 * 60 * 1000, // 1 hour
    promise: true,
    normalizer: ([title, addr]) => `${title}|${addr}`,
  }
);

// Export memoized version
export const googlePlaces = {
  searchAndGetPhotos: memoizedSearchAndGetPhotos,
  downloadPhoto: googlePlacesService.downloadPhoto.bind(googlePlacesService),
  getPhotoUrl: googlePlacesService.getPhotoUrl.bind(googlePlacesService),
};
