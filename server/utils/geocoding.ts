import memoizee from 'memoizee';

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  displayName: string;
}

async function geocodeLocationInternal(location: string): Promise<GeocodeResult | null> {
  try {
    // Try full address first
    const encodedLocation = encodeURIComponent(location);
    let response = await fetch(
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

    let data = await response.json();

    // If no results, try extracting city and state as fallback
    if (!data || data.length === 0) {
      console.log('[GEOCODING] Full address not found, trying city/state fallback...');
      
      // Try to extract city and state from the address
      // Look for pattern: "..., City Name, ST ..." or "Street City, ST ZIP"
      // Split by comma and find the state abbreviation
      const parts = location.split(',').map(p => p.trim());
      let fallbackFound = false;
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        // Check if this part starts with a 2-letter state abbreviation
        const stateMatch = part.match(/^([A-Z]{2})\b/);
        if (stateMatch && i > 0) {
          const state = stateMatch[1];
          const previousPart = parts[i - 1];
          const words = previousPart.split(/\s+/).filter(w => w.length > 0);
          
          // Try with last 2 words (for "Los Angeles", "St. Louis", etc.)
          // If that fails, try with just the last word
          for (let wordCount = Math.min(2, words.length); wordCount >= 1; wordCount--) {
            const cityWords = words.slice(-wordCount);
            const city = cityWords.join(' ');
            const cityState = `${city}, ${state}`;
            
            console.log(`[GEOCODING] Trying fallback location: ${cityState}`);
            
            const fallbackEncoded = encodeURIComponent(cityState);
            response = await fetch(
              `https://nominatim.openstreetmap.org/search?format=json&q=${fallbackEncoded}&limit=1`,
              {
                headers: {
                  'User-Agent': 'Lovebirds-App/1.0',
                },
              }
            );
            
            if (response.ok) {
              const fallbackData = await response.json();
              if (fallbackData && fallbackData.length > 0) {
                data = fallbackData;
                fallbackFound = true;
                break;
              }
            }
          }
          
          if (fallbackFound) {
            break;
          }
        }
      }
      
      // If still no results, return null
      if (!data || data.length === 0) {
        console.log('[GEOCODING] Fallback also failed, no results found');
        return null;
      }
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
