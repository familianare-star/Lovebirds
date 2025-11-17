// Database connection with automatic source detection and driver selection
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import { Pool as PgPool } from 'pg';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import ws from "ws";
import * as schema from "@shared/schema";
import fs from "fs";

neonConfig.webSocketConstructor = ws;

interface DatabaseConfig {
  url: string;
  useNeonDriver: boolean;
  source: 'replitdb' | 'env';
}

function isNeonDatabase(url: string): boolean {
  const lowerUrl = url.toLowerCase();
  return lowerUrl.includes('neon.tech') || lowerUrl.includes('ep-');
}

function getDatabaseConfig(): DatabaseConfig {
  console.log('[DB] Initializing database connection...');
  console.log('[DB] Environment:', process.env.NODE_ENV || 'development');
  
  let url: string | undefined;
  let source: 'replitdb' | 'env' = 'env';
  
  // For production deployments, PRIORITIZE /tmp/replitdb file
  // This file contains the production database URL set by Replit
  try {
    if (fs.existsSync('/tmp/replitdb')) {
      const fileUrl = fs.readFileSync('/tmp/replitdb', 'utf-8').trim();
      if (fileUrl) {
        url = fileUrl;
        source = 'replitdb';
        console.log('[DB] ✅ Using production database from /tmp/replitdb');
      }
    }
  } catch (error) {
    console.log('[DB] Could not read /tmp/replitdb:', error);
  }
  
  // Fall back to DATABASE_URL environment variable
  if (!url && process.env.DATABASE_URL) {
    url = process.env.DATABASE_URL;
    source = 'env';
    console.log('[DB] ✅ Using database from DATABASE_URL environment variable');
  }
  
  if (!url) {
    console.error('[DB] ❌ No database URL found!');
    console.error('[DB] - /tmp/replitdb file does not exist or is empty');
    console.error('[DB] - DATABASE_URL environment variable is not set');
    throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
  }

  const useNeonDriver = isNeonDatabase(url);
  const host = url.split('@')[1]?.split('/')[0] || 'unknown';
  
  console.log('[DB] Database host:', host);
  console.log('[DB] Driver:', useNeonDriver ? 'Neon Serverless WebSocket' : 'Standard PostgreSQL (pg)');
  
  return { url, useNeonDriver, source };
}

const config = getDatabaseConfig();

// Use the appropriate driver based on database type
export const pool = config.useNeonDriver
  ? new NeonPool({ connectionString: config.url })
  : new PgPool({ connectionString: config.url });

export const db = config.useNeonDriver
  ? drizzleNeon(pool as NeonPool, { schema })
  : drizzlePg(pool as PgPool, { schema });
