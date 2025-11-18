import { db } from './db';
import { activities } from '@shared/schema';
import { geocodeLocation } from './utils/geocoding';
import { eq } from 'drizzle-orm';

/**
 * Parse a location string into structured address components
 * Handles formats like:
 * - "810 Matson Place, East Price Hill, Cincinnati, OH"
 * - "6300 Kings Island Drive, Mason, OH"
 * - "Multiple Great Parks locations"
 */
function parseAddress(location: string): {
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
      
      // City is usually the part before state
      if (i > 0) {
        const cityPart = parts[i - 1];
        // Extract just the city name (remove neighborhood if present)
        const cityWords = cityPart.split(/\s+/);
        city = cityWords[cityWords.length - 1]; // Last word is usually the city
        
        // If there's a part before the city, it's likely the street
        if (i > 1) {
          street = parts.slice(0, i - 1).join(', ');
        } else if (cityWords.length > 1) {
          // The rest might be street or neighborhood
          const potentialStreet = cityWords.slice(0, -1).join(' ');
          // Check if it looks like a street address (has numbers)
          if (/\d/.test(potentialStreet)) {
            street = potentialStreet;
          }
        }
      }
      break;
    }
  }
  
  // Fallback: if we couldn't parse structured data, try to extract city
  if (!city && parts.length >= 2) {
    // Look for common Ohio city names
    const lastPart = parts[parts.length - 1];
    const secondLastPart = parts[parts.length - 2];
    
    if (lastPart.includes('OH') || lastPart.includes('KY')) {
      state = lastPart.includes('OH') ? 'OH' : 'KY';
      city = secondLastPart.split(/\s+/).pop() || null;
    }
  }

  return { street, city, state, zipCode };
}

async function geocodeActivities() {
  console.log('Starting geocoding process...\n');
  
  // Fetch all activities
  const allActivities = await db.select().from(activities);
  console.log(`Found ${allActivities.length} activities to geocode\n`);
  
  let successCount = 0;
  let skipCount = 0;
  let failCount = 0;
  
  // Add delay between requests to avoid rate limiting (1 second)
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  
  for (let i = 0; i < allActivities.length; i++) {
    const activity = allActivities[i];
    const progress = `[${i + 1}/${allActivities.length}]`;
    
    // Skip if already geocoded
    if (activity.latitude && activity.longitude) {
      console.log(`${progress} SKIP: "${activity.title}" - already geocoded`);
      skipCount++;
      continue;
    }
    
    console.log(`${progress} Processing: "${activity.title}"`);
    console.log(`  Location: ${activity.location}`);
    
    // Parse address
    const parsed = parseAddress(activity.location);
    console.log(`  Parsed: street="${parsed.street}", city="${parsed.city}", state="${parsed.state}", zip="${parsed.zipCode}"`);
    
    // Geocode the full location string
    const geocoded = await geocodeLocation(activity.location);
    
    if (geocoded) {
      console.log(`  ✓ Geocoded: ${geocoded.latitude}, ${geocoded.longitude}`);
      
      // Update activity with parsed address and coordinates
      await db
        .update(activities)
        .set({
          street: parsed.street,
          city: parsed.city,
          state: parsed.state,
          zipCode: parsed.zipCode,
          latitude: geocoded.latitude,
          longitude: geocoded.longitude,
        })
        .where(eq(activities.id, activity.id));
      
      successCount++;
      console.log(`  ✓ Updated in database\n`);
    } else {
      console.log(`  ✗ Geocoding failed\n`);
      failCount++;
    }
    
    // Delay to avoid rate limiting (respect OSM usage policy)
    if (i < allActivities.length - 1) {
      await delay(1000);
    }
  }
  
  console.log('\n=== Geocoding Complete ===');
  console.log(`Total activities: ${allActivities.length}`);
  console.log(`Successfully geocoded: ${successCount}`);
  console.log(`Already geocoded (skipped): ${skipCount}`);
  console.log(`Failed: ${failCount}`);
}

geocodeActivities()
  .then(() => {
    console.log('\nScript completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error during geocoding:', error);
    process.exit(1);
  });
