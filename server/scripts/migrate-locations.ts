import { db } from '../db';
import { activities } from '@shared/schema';
import { geocodeLocation } from '../utils/geocoding';
import { eq } from 'drizzle-orm';

/**
 * Parse location string into structured address components
 * Scans from right to left to correctly identify state and city
 * 
 * Handles various formats:
 * - "123 Main St, Cincinnati, OH"
 * - "7311 TN-100, Nashville, TN"
 * - "Cincinnati, OH"
 * - "Downtown Cincinnati, OH 45202"
 */
function parseLocation(location: string): {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
} {
  if (!location) return {};

  let remaining = location.trim();
  let zipCode: string | undefined;
  let state: string | undefined;
  
  // Try to match state + ZIP at the end: "City, ST 12345" or "City, ST, 12345"
  const stateZipMatch = remaining.match(/[,\s]+([A-Za-z]{2})[,\s]+(\d{5}(?:-\d{4})?)\s*$/);
  if (stateZipMatch) {
    state = stateZipMatch[1].toUpperCase();
    zipCode = stateZipMatch[2];
    remaining = remaining.slice(0, stateZipMatch.index!).trim();
  } else {
    // Try to match just state at the end: "City, ST"
    const stateMatch = remaining.match(/[,\s]+([A-Za-z]{2})\s*$/);
    if (stateMatch) {
      state = stateMatch[1].toUpperCase();
      remaining = remaining.slice(0, stateMatch.index!).trim();
      
      // After extracting state, check if there's a trailing ZIP
      const zipMatch = remaining.match(/[,\s]+(\d{5}(?:-\d{4})?)\s*$/);
      if (zipMatch) {
        zipCode = zipMatch[1];
        remaining = remaining.slice(0, zipMatch.index!).trim();
      }
    }
  }
  
  // Remove trailing commas and whitespace
  remaining = remaining.replace(/[,\s]+$/, '').trim();
  
  // Split remaining parts by comma
  const parts = remaining.split(',').map(p => p.trim()).filter(p => p);
  
  // Parse city and street from remaining parts
  let city: string | undefined;
  let street: string | undefined;
  
  if (parts.length === 0) {
    // No parts left - use parsed state/zip only
    city = undefined;
    street = undefined;
  } else if (parts.length === 1) {
    // Single part - if it contains a street number at start, it's a street
    // Otherwise, it's the city
    const part = parts[0];
    if (/^\d+\s/.test(part)) {
      // Starts with number, likely a street address
      street = part;
    } else {
      // Likely a city or place name
      city = part;
    }
  } else {
    // Multiple parts - last is city, rest is street
    city = parts[parts.length - 1];
    street = parts.slice(0, -1).join(', ');
  }
  
  return {
    street: street || undefined,
    city: city || undefined,
    state: state || undefined,
    zipCode: zipCode || undefined,
  };
}

async function migrateLocations() {
  console.log('Starting location migration...\n');
  
  // Fetch all activities
  const allActivities = await db.select().from(activities);
  console.log(`Found ${allActivities.length} activities to migrate\n`);
  
  let updated = 0;
  let skipped = 0;
  let regeocodedCount = 0;
  
  for (const activity of allActivities) {
    // Skip if structured fields already populated
    if (activity.city && activity.state) {
      console.log(`✓ Skipping "${activity.title}" - already has structured data`);
      skipped++;
      continue;
    }
    
    // Parse location field (skip if null)
    if (!activity.location) {
      console.log(`⚠ Skipping "${activity.title}" - no location data`);
      skipped++;
      continue;
    }
    const parsed = parseLocation(activity.location);
    
    if (!parsed.city && !parsed.state) {
      console.log(`⚠ Could not parse location for "${activity.title}": "${activity.location}"`);
      skipped++;
      continue;
    }
    
    console.log(`\nMigrating "${activity.title}":`);
    console.log(`  Original: ${activity.location}`);
    console.log(`  Parsed: ${JSON.stringify(parsed, null, 2)}`);
    
    // Compute new location field
    const parts = [];
    if (parsed.street) parts.push(parsed.street);
    if (parsed.city) parts.push(parsed.city);
    if (parsed.state) parts.push(parsed.state);
    if (parsed.zipCode) parts.push(parsed.zipCode);
    const newLocation = parts.join(', ');
    
    // Prepare update data
    const updateData: any = {
      street: parsed.street || null,
      city: parsed.city || null,
      state: parsed.state || null,
      zipCode: parsed.zipCode || null,
      location: newLocation,
    };
    
    // Re-geocode if coordinates are missing
    if (!activity.latitude || !activity.longitude) {
      if (parsed.city && parsed.state) {
        console.log(`  Re-geocoding...`);
        const geoQuery = parsed.street
          ? `${parsed.street}, ${parsed.city}, ${parsed.state}${parsed.zipCode ? ' ' + parsed.zipCode : ''}`
          : `${parsed.city}, ${parsed.state}`;
        
        const geocoded = await geocodeLocation(geoQuery);
        if (geocoded) {
          updateData.latitude = geocoded.latitude;
          updateData.longitude = geocoded.longitude;
          console.log(`  ✅ Geocoded to: ${geocoded.latitude}, ${geocoded.longitude}`);
          regeocodedCount++;
        } else {
          console.log(`  ❌ Failed to geocode`);
        }
      }
    }
    
    // Update activity
    await db.update(activities)
      .set(updateData)
      .where(eq(activities.id, activity.id));
    
    console.log(`  ✓ Updated successfully`);
    updated++;
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('Migration complete!');
  console.log(`  Updated: ${updated}`);
  console.log(`  Skipped: ${skipped}`);
  console.log(`  Re-geocoded: ${regeocodedCount}`);
  console.log('='.repeat(60));
}

// Run migration
migrateLocations()
  .then(() => {
    console.log('\n✅ Migration script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  });
