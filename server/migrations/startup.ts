import { db } from '../db';
import { sql } from 'drizzle-orm';

/**
 * Startup migrations - run automatically on server boot
 * These are idempotent (safe to run multiple times)
 */
export async function runStartupMigrations() {
  console.log('[STARTUP MIGRATION] Running database migrations...');
  
  try {
    // Check if users table exists - if not, we need to run full schema setup
    const tableCheck = await db.execute(sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      );
    `);
    
    const tablesExist = tableCheck.rows[0]?.exists;
    
    if (!tablesExist) {
      console.log('[STARTUP MIGRATION] ⚠️  Tables do not exist. Please run "npm run db:push" to initialize the database schema.');
      console.log('[STARTUP MIGRATION] ⏭️  Skipping column migrations (tables will be created with correct schema)');
      return;
    }
    
    // Add replit_sub column for OAuth integration (if not exists)
    await db.execute(sql`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS replit_sub VARCHAR
    `);
    console.log('[STARTUP MIGRATION] ✅ Added replit_sub column');
    
    // Create unique index on replit_sub (if not exists)
    await db.execute(sql`
      CREATE UNIQUE INDEX IF NOT EXISTS users_replit_sub_unique 
      ON users(replit_sub) 
      WHERE replit_sub IS NOT NULL
    `);
    console.log('[STARTUP MIGRATION] ✅ Created unique index on replit_sub');
    
    // Add Google Places integration columns to activities table
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS image_attributions TEXT[]
    `);
    console.log('[STARTUP MIGRATION] ✅ Added image_attributions column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS google_place_id VARCHAR(200)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added google_place_id column');
    
    // Add image sync tracking columns
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS last_image_sync_at TIMESTAMP
    `);
    console.log('[STARTUP MIGRATION] ✅ Added last_image_sync_at column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS image_source VARCHAR(50)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added image_source column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS sync_status VARCHAR(20)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added sync_status column');
    
    console.log('[STARTUP MIGRATION] ✅ All migrations completed successfully!');
  } catch (error) {
    console.error('[STARTUP MIGRATION] ❌ Migration failed:', error);
    console.error('[STARTUP MIGRATION] Continuing server startup...');
    // Don't throw - allow server to start even if migrations fail
  }
}
