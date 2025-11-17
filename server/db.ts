// From javascript_database blueprint
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import fs from "fs";

neonConfig.webSocketConstructor = ws;

function getDatabaseUrl(): string {
  console.log('[DB] Checking for database connection...');
  
  // Check for DATABASE_URL environment variable first
  if (process.env.DATABASE_URL) {
    console.log('[DB] ✅ Found DATABASE_URL in environment variables');
    return process.env.DATABASE_URL;
  }
  
  // For production deployments, also check /tmp/replitdb file
  try {
    if (fs.existsSync('/tmp/replitdb')) {
      const url = fs.readFileSync('/tmp/replitdb', 'utf-8').trim();
      if (url) {
        console.log('[DB] ✅ Found DATABASE_URL in /tmp/replitdb file (production)');
        return url;
      }
    } else {
      console.log('[DB] /tmp/replitdb file does not exist');
    }
  } catch (error) {
    console.log('[DB] Error reading /tmp/replitdb:', error);
  }

  console.error('[DB] ❌ DATABASE_URL not found in environment or /tmp/replitdb');
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const databaseUrl = getDatabaseUrl();
export const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle({ client: pool, schema });
