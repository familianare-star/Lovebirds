// From javascript_database blueprint
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import fs from "fs";

neonConfig.webSocketConstructor = ws;

function getDatabaseUrl(): string {
  console.log('[DB] Checking for database connection...');
  console.log('[DB] Environment:', process.env.NODE_ENV || 'production');
  
  // For production deployments, PRIORITIZE /tmp/replitdb file
  // This file contains the production database URL set by Replit
  try {
    if (fs.existsSync('/tmp/replitdb')) {
      const url = fs.readFileSync('/tmp/replitdb', 'utf-8').trim();
      if (url) {
        console.log('[DB] ✅ Using production database from /tmp/replitdb');
        console.log('[DB] Production database host:', url.split('@')[1]?.split('/')[0] || 'unknown');
        return url;
      }
    }
  } catch (error) {
    console.log('[DB] Could not read /tmp/replitdb:', error);
  }
  
  // Fall back to DATABASE_URL environment variable for development
  if (process.env.DATABASE_URL) {
    console.log('[DB] ✅ Using development database from DATABASE_URL env var');
    const host = process.env.DATABASE_URL.split('@')[1]?.split('/')[0] || 'unknown';
    console.log('[DB] Development database host:', host);
    return process.env.DATABASE_URL;
  }

  console.error('[DB] ❌ No database URL found!');
  console.error('[DB] - /tmp/replitdb file does not exist or is empty');
  console.error('[DB] - DATABASE_URL environment variable is not set');
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const databaseUrl = getDatabaseUrl();
export const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle({ client: pool, schema });
