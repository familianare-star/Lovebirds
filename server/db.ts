// Database connection with automatic driver selection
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
  isProduction: boolean;
}

function getDatabaseConfig(): DatabaseConfig {
  console.log('[DB] Checking for database connection...');
  console.log('[DB] Environment:', process.env.NODE_ENV || 'production');
  
  // For production deployments, PRIORITIZE /tmp/replitdb file
  // This file contains the production database URL set by Replit (standard PostgreSQL)
  try {
    if (fs.existsSync('/tmp/replitdb')) {
      const url = fs.readFileSync('/tmp/replitdb', 'utf-8').trim();
      if (url) {
        console.log('[DB] ✅ Using production database from /tmp/replitdb');
        console.log('[DB] Production database host:', url.split('@')[1]?.split('/')[0] || 'unknown');
        console.log('[DB] Driver: Standard PostgreSQL (pg)');
        return { url, isProduction: true };
      }
    }
  } catch (error) {
    console.log('[DB] Could not read /tmp/replitdb:', error);
  }
  
  // Fall back to DATABASE_URL environment variable for development (Neon serverless)
  if (process.env.DATABASE_URL) {
    console.log('[DB] ✅ Using development database from DATABASE_URL env var');
    const host = process.env.DATABASE_URL.split('@')[1]?.split('/')[0] || 'unknown';
    console.log('[DB] Development database host:', host);
    console.log('[DB] Driver: Neon Serverless WebSocket');
    return { url: process.env.DATABASE_URL, isProduction: false };
  }

  console.error('[DB] ❌ No database URL found!');
  console.error('[DB] - /tmp/replitdb file does not exist or is empty');
  console.error('[DB] - DATABASE_URL environment variable is not set');
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const config = getDatabaseConfig();

// Use the appropriate driver based on database type
export const pool = config.isProduction 
  ? new PgPool({ connectionString: config.url })
  : new NeonPool({ connectionString: config.url });

export const db = config.isProduction
  ? drizzlePg(pool as PgPool, { schema })
  : drizzleNeon(pool as NeonPool, { schema });
