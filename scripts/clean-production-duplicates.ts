#!/usr/bin/env tsx
/**
 * Clean Production Database - Remove Duplicate Activities
 * 
 * This script removes ~26,000 duplicate activities from the production database
 * that are causing excessive data transfer and quota issues.
 */

import { Pool } from '@neondatabase/serverless';
import ws from 'ws';

const PRODUCTION_DATABASE_URL = process.env.PRODUCTION_DATABASE_URL || process.env.DATABASE_URL;

async function cleanDuplicates() {
  if (!PRODUCTION_DATABASE_URL) {
    console.error('❌ Error: No database URL provided');
    console.error('Set PRODUCTION_DATABASE_URL or DATABASE_URL environment variable');
    process.exit(1);
  }

  console.log('🔗 Connecting to production database...');
  const pool = new Pool({ 
    connectionString: PRODUCTION_DATABASE_URL,
    // @ts-ignore - ws is a valid WebSocket implementation
    webSocketConstructor: ws
  });

  try {
    // First, count total activities
    console.log('\n📊 Checking current state...');
    const countResult = await pool.query('SELECT COUNT(*) as total FROM activities');
    const totalBefore = parseInt(countResult.rows[0].total);
    console.log(`   Total activities: ${totalBefore.toLocaleString()}`);

    // Count duplicates
    const duplicateCheckResult = await pool.query(`
      SELECT COUNT(*) as duplicate_count
      FROM (
        SELECT title, location, COUNT(*) as cnt
        FROM activities
        GROUP BY title, location
        HAVING COUNT(*) > 1
      ) duplicates
    `);
    const duplicateGroups = parseInt(duplicateCheckResult.rows[0].duplicate_count);
    console.log(`   Duplicate groups found: ${duplicateGroups.toLocaleString()}`);

    if (duplicateGroups === 0) {
      console.log('\n✅ No duplicates found! Database is clean.');
      await pool.end();
      return;
    }

    // Delete duplicates (keep oldest copy)
    console.log('\n🧹 Removing duplicates (keeping oldest copy)...');
    const deleteResult = await pool.query(`
      WITH duplicates_cte AS (
        SELECT 
          id,
          title,
          location,
          ROW_NUMBER() OVER (
            PARTITION BY title, location 
            ORDER BY id ASC
          ) as rn
        FROM activities
      )
      DELETE FROM activities
      USING duplicates_cte
      WHERE activities.id = duplicates_cte.id
        AND duplicates_cte.rn > 1
    `);

    const deletedCount = deleteResult.rowCount || 0;
    console.log(`   ✅ Deleted ${deletedCount.toLocaleString()} duplicate activities`);

    // Count remaining
    const finalCountResult = await pool.query('SELECT COUNT(*) as total FROM activities');
    const totalAfter = parseInt(finalCountResult.rows[0].total);
    console.log(`   ✅ Remaining activities: ${totalAfter.toLocaleString()}`);

    console.log('\n🎉 Cleanup complete!');
    console.log(`   Removed: ${deletedCount.toLocaleString()} duplicates`);
    console.log(`   Kept: ${totalAfter.toLocaleString()} unique activities`);
    console.log('\n💡 This should immediately reduce your data transfer usage.');

    await pool.end();
  } catch (error) {
    console.error('\n❌ Error during cleanup:', error);
    await pool.end();
    process.exit(1);
  }
}

cleanDuplicates();
