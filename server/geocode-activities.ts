import { db } from './db';
import { activities } from '@shared/schema';
import { geocodeLocation } from './utils/geocoding';
import { parseAddress } from './utils/addressParser';
import { eq } from 'drizzle-orm';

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
