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
    
    // Fix image_url column to support long Google Places URLs
    // Google Places photo URLs are often >500 characters
    // Only alter if the column exists and isn't already TEXT
    await db.execute(sql`
      DO $$ 
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'prospect_businesses' 
          AND column_name = 'image_url'
          AND data_type != 'text'
        ) THEN
          ALTER TABLE prospect_businesses ALTER COLUMN image_url TYPE TEXT;
        END IF;
      END $$;
    `);
    console.log('[STARTUP MIGRATION] ✅ Fixed image_url column to TEXT type for long URLs');
    
    console.log('[STARTUP MIGRATION] ✅ All migrations completed successfully!');
  } catch (error) {
    console.error('[STARTUP MIGRATION] ❌ Migration failed:', error);
    console.error('[STARTUP MIGRATION] Server cannot start without required schema changes');
    throw error; // Halt server startup on migration failure
  }
}
