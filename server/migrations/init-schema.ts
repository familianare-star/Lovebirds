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
    
    console.log('[SCHEMA INIT] ⚙️  Initializing database schema...');
    console.log('[SCHEMA INIT] Running drizzle-kit push...');
    
    // Get database URL and ensure it's set for drizzle-kit
    const databaseUrl = getDatabaseUrl();
    if (!databaseUrl) {
      throw new Error('DATABASE_URL not found in environment or /tmp/replitdb');
    }
    
    // Run drizzle-kit push to create all tables
    // Make sure DATABASE_URL is in the environment for drizzle.config.ts
    const { stdout, stderr } = await execAsync('npx drizzle-kit push --yes', {
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl, // Ensure DATABASE_URL is set
      },
      timeout: 60000, // 60 second timeout
    });
    
    if (stdout) console.log('[SCHEMA INIT]', stdout);
    if (stderr && !stderr.includes('No config path provided')) {
      console.error('[SCHEMA INIT]', stderr);
    }
    
    console.log('[SCHEMA INIT] ✅ Database schema initialized successfully!');
    return true;
  } catch (error) {
    console.error('[SCHEMA INIT] ❌ Failed to initialize database schema:', error);
    console.error('[SCHEMA INIT] Please run "npm run db:push" manually');
    return false;
  }
}
