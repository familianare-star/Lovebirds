import { db } from "./db";
import { activities } from "@shared/schema";
import { isNull, like, and, eq } from "drizzle-orm";
import { geocodeLocation } from "./utils/geocoding";

async function geocodeCincinnatiActivities() {
  console.log("🔍 Finding Cincinnati activities without coordinates...");
  
  const activitiesWithoutCoords = await db
    .select()
    .from(activities)
    .where(and(
      like(activities.location, '%Cincinnati%'),
      isNull(activities.latitude)
    )!);

  console.log(`Found ${activitiesWithoutCoords.length} activities to geocode\n`);

  let successCount = 0;
  let failCount = 0;

  for (const activity of activitiesWithoutCoords) {
    console.log(`Geocoding: ${activity.title}`);
    console.log(`  Address: ${activity.location}`);

    try {
      const result = await geocodeLocation(activity.location);
      
      if (result) {
        await db
          .update(activities)
          .set({
            latitude: result.latitude,
            longitude: result.longitude,
          })
          .where(eq(activities.id, activity.id));
        
        console.log(`  ✅ Success: ${result.latitude}, ${result.longitude}`);
        successCount++;
      } else {
        console.log(`  ❌ Failed: No geocoding result`);
        failCount++;
      }
    } catch (error) {
      console.log(`  ❌ Error: ${error}`);
      failCount++;
    }

    // Rate limit: Wait 2 seconds between requests to avoid 503 errors
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log(`\n✨ Geocoding complete!`);
  console.log(`  Success: ${successCount}`);
  console.log(`  Failed: ${failCount}`);
  
  process.exit(0);
}

geocodeCincinnatiActivities().catch(console.error);
