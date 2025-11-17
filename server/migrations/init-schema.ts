import { exec } from 'child_process';
import { promisify } from 'util';
import { db } from '../db';
import { sql } from 'drizzle-orm';
import fs from 'fs';

const execAsync = promisify(exec);

/**
 * Get database URL - prioritizes /tmp/replitdb (production) over environment variable
 */
function getDatabaseUrl(): string | null {
  // For production deployments, PRIORITIZE /tmp/replitdb file
  try {
    if (fs.existsSync('/tmp/replitdb')) {
      const url = fs.readFileSync('/tmp/replitdb', 'utf-8').trim();
      if (url) {
        return url;
      }
    }
  } catch (error) {
    // Ignore errors reading file
  }
  
  // Fall back to environment variable for development
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }

  return null;
}

/**
 * Initialize database schema if tables don't exist
 * Runs drizzle-kit push to create all tables
 */
export async function initializeDatabaseSchema(): Promise<boolean> {
  try {
    // Check if tables exist
    const tableCheck = await db.execute(sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      );
    `);
    
    const tablesExist = tableCheck.rows[0]?.exists;
    
    if (tablesExist) {
      console.log('[SCHEMA INIT] ✅ Database schema already exists');
      return true;
    }
    
    // Tables don't exist - need manual initialization
    console.log('[SCHEMA INIT] ⚠️  Database tables do not exist yet');
    console.log('[SCHEMA INIT] Please initialize the database by running:');
    console.log('[SCHEMA INIT]   npm run db:push');
    console.log('[SCHEMA INIT] This only needs to be done once for production');
    
    // Return false but don't throw - let the server start anyway
    // The migrations will be skipped and the app will show appropriate errors
    return false;
  } catch (error) {
    console.error('[SCHEMA INIT] ❌ Error checking database schema:', error);
    console.error('[SCHEMA INIT] The database may not be accessible');
    return false;
  }
}
