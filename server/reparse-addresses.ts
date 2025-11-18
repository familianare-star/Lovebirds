import { db } from './db';
import { activities } from '@shared/schema';
import { parseAddress } from './utils/addressParser';
import { eq } from 'drizzle-orm';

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
