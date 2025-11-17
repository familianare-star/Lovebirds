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
  
  const isDeployment = process.env.REPLIT_DEPLOYMENT === '1';
  console.log('[DB] Is Production Deployment:', isDeployment);
  
  let url: string | undefined;
  let source: 'replitdb' | 'env' = 'env';
  
  // Get DATABASE_URL
  if (process.env.DATABASE_URL) {
    url = process.env.DATABASE_URL;
    source = 'env';
    console.log('[DB] ✅ Found DATABASE_URL environment variable');
  }
  
  if (!url) {
    console.error('[DB] ❌ No database URL found!');
    console.error('[DB] - DATABASE_URL environment variable is not set');
    throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
  }

  const host = url.split('@')[1]?.split('/')[0] || 'unknown';
  console.log('[DB] Database host:', host);
  
  // Check if production deployment is trying to use development database
  if (isDeployment && host.includes('helium')) {
    console.error('[DB] ❌ CRITICAL ERROR: Production deployment cannot use development database proxy!');
    console.error('[DB] The "helium" hostname only works in the Replit workspace.');
    console.error('[DB] You need to provision a production database or update DATABASE_URL.');
    console.error('[DB] Contact Replit support if production database was not auto-created.');
    throw new Error('Production deployment requires a production database. Current DATABASE_URL points to development proxy which is not accessible from deployed apps.');
  }

  const useNeonDriver = isNeonDatabase(url);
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
