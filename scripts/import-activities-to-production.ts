#!/usr/bin/env tsx
/**
 * Import Activities to Production Database
 * 
 * This script imports all approved activities from the CSV export into the production database.
 * It handles duplicate detection and provides detailed progress reporting.
 */

import { Pool } from '@neondatabase/serverless';
import * as fs from 'fs';
import * as path from 'path';

const CSV_FILE = '/tmp/activities_export.csv';

async function importActivities() {
  // Get production database URL from environment or use default
  const productionDbUrl = process.env.PRODUCTION_DATABASE_URL || process.env.DATABASE_URL;
  
  if (!productionDbUrl) {
    console.error('❌ Error: No database URL provided');
    console.error('Set PRODUCTION_DATABASE_URL or DATABASE_URL environment variable');
    process.exit(1);
  }

  console.log('🔗 Connecting to production database...');
  const pool = new Pool({ connectionString: productionDbUrl });

  try {
    // Check if CSV file exists
    if (!fs.existsSync(CSV_FILE)) {
      console.error(`❌ Error: CSV file not found at ${CSV_FILE}`);
      process.exit(1);
    }

    console.log('📊 Checking current database state...');
    
    // Get current activity count
    const countResult = await pool.query('SELECT COUNT(*) as count FROM activities');
    const beforeCount = parseInt(countResult.rows[0].count);
    console.log(`📈 Current activities in database: ${beforeCount}`);

    // Check if table has data
    if (beforeCount > 0) {
      console.log('⚠️  Database already has activities. This will attempt to insert new ones and skip duplicates.');
    }

    console.log('📁 Reading CSV file...');
    const csvContent = fs.readFileSync(CSV_FILE, 'utf-8');
    const lines = csvContent.split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    
    console.log(`📋 Found ${lines.length - 1} activities to import`);
    console.log('🚀 Starting import...\n');

    let imported = 0;
    let skipped = 0;
    let errors = 0;

    // Process each line (skip header)
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      
      try {
        // Parse CSV line (handle quoted values with commas)
        const values: string[] = [];
        let currentValue = '';
        let inQuotes = false;
        
        for (let j = 0; j < lines[i].length; j++) {
          const char = lines[i][j];
          
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            values.push(currentValue.trim());
            currentValue = '';
          } else {
            currentValue += char;
          }
        }
        values.push(currentValue.trim());

        // Map values to column names
        const activity: any = {};
        headers.forEach((header, idx) => {
          let value = values[idx]?.replace(/^"|"$/g, '').trim();
          
          // Handle NULL values
          if (!value || value === 'NULL' || value === '') {
            activity[header] = null;
          } else if (header === 'image_urls') {
            // Parse array format {url1,url2}
            value = value.replace(/^{|}$/g, '');
            activity[header] = value ? value.split(',').filter(Boolean) : [];
          } else if (header === 'featured' || header === 'requires_reservation') {
            activity[header] = value === 't' || value === 'true';
          } else if (header === 'latitude' || header === 'longitude' || header === 'price_min' || header === 'price_max') {
            activity[header] = value ? parseFloat(value) : null;
          } else {
            activity[header] = value;
          }
        });

        // Insert into database
        const insertQuery = `
          INSERT INTO activities (
            id, title, description, category_id, location, image_urls, 
            website, price_min, price_max, featured, status, 
            requires_reservation, latitude, longitude, city, state,
            created_at, updated_at, business_id
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19
          )
          ON CONFLICT (id) DO NOTHING
          RETURNING id;
        `;

        const result = await pool.query(insertQuery, [
          activity.id,
          activity.title,
          activity.description,
          activity.category_id,
          activity.location,
          activity.image_urls,
          activity.website,
          activity.price_min,
          activity.price_max,
          activity.featured,
          activity.status,
          activity.requires_reservation,
          activity.latitude,
          activity.longitude,
          activity.city,
          activity.state,
          activity.created_at,
          activity.updated_at,
          activity.business_id
        ]);

        if (result.rowCount && result.rowCount > 0) {
          imported++;
          if (imported % 100 === 0) {
            console.log(`✅ Imported ${imported} activities...`);
          }
        } else {
          skipped++;
        }
      } catch (error: any) {
        errors++;
        if (errors <= 5) { // Only show first 5 errors
          console.error(`❌ Error importing activity at line ${i}:`, error.message);
        }
      }
    }

    // Get final count
    const finalCountResult = await pool.query('SELECT COUNT(*) as count FROM activities');
    const afterCount = parseInt(finalCountResult.rows[0].count);

    console.log('\n📊 Import Summary:');
    console.log(`   ✅ Successfully imported: ${imported}`);
    console.log(`   ⏭️  Skipped (duplicates): ${skipped}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log(`   📈 Before: ${beforeCount} activities`);
    console.log(`   📈 After: ${afterCount} activities`);
    console.log(`   📈 Net increase: ${afterCount - beforeCount} activities`);

    if (afterCount >= 1698) {
      console.log('\n🎉 SUCCESS! Production database now has all 1,698+ activities!');
    } else {
      console.log(`\n⚠️  Warning: Expected 1,698 activities but database has ${afterCount}`);
    }

  } catch (error: any) {
    console.error('❌ Fatal error:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

importActivities();

"postgresql://neondb_owner:npg_jcQUNP6rkY7X@ep-flat-cell-adu1pknk-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require" npm run tsx scripts/clean-production-duplicates.ts