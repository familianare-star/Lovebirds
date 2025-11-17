// From javascript_database blueprint
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import fs from "fs";

neonConfig.webSocketConstructor = ws;

function getDatabaseUrl(): string {
  // For production deployments, DATABASE_URL is stored in /tmp/replitdb file
  try {
    if (fs.existsSync('/tmp/replitdb')) {
      const url = fs.readFileSync('/tmp/replitdb', 'utf-8').trim();
      if (url) {
        console.log('[DB] Using production database from /tmp/replitdb');
        return url;
      }
    }
  } catch (error) {
    console.log('[DB] Could not read /tmp/replitdb, falling back to environment variable');
  }

  // Fall back to environment variable for development
  if (process.env.DATABASE_URL) {
    console.log('[DB] Using development database from DATABASE_URL env var');
    return process.env.DATABASE_URL;
  }

  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const databaseUrl = getDatabaseUrl();
export const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle({ client: pool, schema });
