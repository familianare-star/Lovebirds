/**
 * Parse a location string into structured address components
 * Handles formats like:
 * - "810 Matson Place, East Price Hill, Cincinnati, OH"
 * - "6300 Kings Island Drive, Mason, OH"
 * - "Multiple Great Parks locations"
 * 
 * IMPORTANT: Preserves full multi-word city names (e.g., "West Chester", "Blue Ash")
 */
export function parseAddress(location: string): {
  street: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
} {
  if (!location || location.trim() === '') {
    return { street: null, city: null, state: null, zipCode: null };
  }

  // Split by comma
  const parts = location.split(',').map(p => p.trim());
  
  let street: string | null = null;
  let city: string | null = null;
  let state: string | null = null;
  let zipCode: string | null = null;

  // Look for state abbreviation (2 capital letters)
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    
    // Check for state abbreviation at the start or with ZIP code
    const stateMatch = part.match(/^([A-Z]{2})(?:\s+(\d{5}))?$/);
    if (stateMatch) {
      state = stateMatch[1];
      zipCode = stateMatch[2] || null;
      
      // City is the entire part before state (preserves multi-word cities)
      if (i > 0) {
        city = parts[i - 1];
        
        // Street is everything before the city part
        if (i > 1) {
          street = parts.slice(0, i - 1).join(', ');
        }
      }
      break;
    }
  }
  
  // Fallback: if we couldn't parse structured data, try to extract city
  if (!city && parts.length >= 2) {
    const lastPart = parts[parts.length - 1];
    const secondLastPart = parts[parts.length - 2];
    
    if (lastPart.includes('OH') || lastPart.includes('KY')) {
      state = lastPart.includes('OH') ? 'OH' : 'KY';
      city = secondLastPart; // Full city name
    }
  }

  return { street, city, state, zipCode };
}
