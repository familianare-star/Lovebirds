import { exec } from 'child_process';
import { promisify } from 'util';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const execAsync = promisify(exec);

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
    
    // Run drizzle-kit push to create all tables
    const { stdout, stderr } = await execAsync('npx drizzle-kit push --yes', {
      env: process.env,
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
