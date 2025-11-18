import { db } from '../db';
import { sql } from 'drizzle-orm';

/**
 * Startup migrations - run automatically on server boot
 * These are idempotent (safe to run multiple times)
 */
export async function runStartupMigrations() {
  console.log('[STARTUP MIGRATION] Running database migrations...');
  
  try {
    // Add replit_sub column for OAuth integration (if not exists)
    // Note: This is a legacy migration that's already deployed in production
    // Future schema changes should use `npm run db:push --force` instead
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
    
    // Add structured address fields to activities table
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS street VARCHAR(200)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added street column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS city VARCHAR(100)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added city column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS state VARCHAR(2)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added state column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added zip_code column');
    
    // Make location nullable since it will be auto-computed from structured fields
    await db.execute(sql`
      ALTER TABLE activities 
      ALTER COLUMN location DROP NOT NULL
    `);
    console.log('[STARTUP MIGRATION] ✅ Made location column nullable');
    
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
    
    // Add website column to activities table
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS website VARCHAR(500)
    `);
    console.log('[STARTUP MIGRATION] ✅ Added website column');
    
    // Add featured columns to activities table
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false NOT NULL
    `);
    console.log('[STARTUP MIGRATION] ✅ Added featured column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS featured_until TIMESTAMP
    `);
    console.log('[STARTUP MIGRATION] ✅ Added featured_until column');
    
    // Add payment-related columns to activities table
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS is_paid BOOLEAN DEFAULT false NOT NULL
    `);
    console.log('[STARTUP MIGRATION] ✅ Added is_paid column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS price INTEGER
    `);
    console.log('[STARTUP MIGRATION] ✅ Added price column');
    
    // Add business relationship columns to activities table
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS business_entity_id VARCHAR
    `);
    console.log('[STARTUP MIGRATION] ✅ Added business_entity_id column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS prospect_business_id VARCHAR
    `);
    console.log('[STARTUP MIGRATION] ✅ Added prospect_business_id column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS revenue_share_percent INTEGER
    `);
    console.log('[STARTUP MIGRATION] ✅ Added revenue_share_percent column');
    
    // Add workflow status columns to activities table
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'approved' NOT NULL
    `);
    console.log('[STARTUP MIGRATION] ✅ Added status column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS submitted_by_user_id VARCHAR
    `);
    console.log('[STARTUP MIGRATION] ✅ Added submitted_by_user_id column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS approved_by_user_id VARCHAR
    `);
    console.log('[STARTUP MIGRATION] ✅ Added approved_by_user_id column');
    
    await db.execute(sql`
      ALTER TABLE activities 
      ADD COLUMN IF NOT EXISTS published_at TIMESTAMP
    `);
    console.log('[STARTUP MIGRATION] ✅ Added published_at column');
    
    console.log('[STARTUP MIGRATION] ✅ All migrations completed successfully!');
  } catch (error) {
    console.error('[STARTUP MIGRATION] ❌ Migration failed:', error);
    console.error('[STARTUP MIGRATION] Server cannot start without required schema changes');
    throw error; // Halt server startup on migration failure
  }
}
