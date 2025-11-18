import { db } from './db';
import { activities } from '@shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Parse a location string into structured address components
 * Fixed version that preserves full city names like "West Chester"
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

async function reparseAddresses() {
  console.log('Re-parsing address fields for all activities...\n');
  
  const allActivities = await db.select().from(activities);
  console.log(`Found ${allActivities.length} activities\n`);
  
  let updateCount = 0;
  
  for (let i = 0; i < allActivities.length; i++) {
    const activity = allActivities[i];
    const progress = `[${i + 1}/${allActivities.length}]`;
    
    console.log(`${progress} Processing: "${activity.title}"`);
    console.log(`  Location: ${activity.location}`);
    
    const parsed = parseAddress(activity.location);
    console.log(`  Parsed: street="${parsed.street}", city="${parsed.city}", state="${parsed.state}", zip="${parsed.zipCode}"`);
    
    // Update only the structured address fields
    await db
      .update(activities)
      .set({
        street: parsed.street,
        city: parsed.city,
        state: parsed.state,
        zipCode: parsed.zipCode,
      })
      .where(eq(activities.id, activity.id));
    
    updateCount++;
    console.log(`  ✓ Updated\n`);
  }
  
  console.log(`\n=== Complete ===`);
  console.log(`Updated ${updateCount} activities`);
}

reparseAddresses()
  .then(() => {
    console.log('\nScript completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error during reparse:', error);
    process.exit(1);
  });
