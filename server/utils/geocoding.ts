import memoizee from 'memoizee';

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  displayName: string;
}

async function geocodeLocationInternal(location: string): Promise<GeocodeResult | null> {
  try {
    const encodedLocation = encodeURIComponent(location);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodedLocation}&limit=1`,
      {
        headers: {
          'User-Agent': 'Lovebirds-App/1.0',
        },
      }
    );

    if (!response.ok) {
      console.error('Geocoding API error:', response.status);
      return null;
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      return null;
    }

    const result = data[0];
    return {
      latitude: parseFloat(result.lat),
      longitude: parseFloat(result.lon),
      displayName: result.display_name,
    };
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

// Cache geocoding results for 1 hour (3600000ms) with max 100 entries
export const geocodeLocation = memoizee(geocodeLocationInternal, {
  maxAge: 3600000,
  max: 100,
  promise: true,
  normalizer: (args) => args[0].toLowerCase().trim(),
});
