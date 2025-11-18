import { db } from "./db";
import { sql } from "drizzle-orm";

async function countData() {
  const tablesToCheck = [
    'categories', 'activities', 'business_entities', 'prospect_businesses',
    'partnership_tiers', 'packages', 'gifts', 'users', 'reviews'
  ];
  
  console.log("\n=== Row Counts ===");
  
  for (const table of tablesToCheck) {
    try {
      const result = await db.execute(sql.raw(`SELECT COUNT(*) as count FROM ${table}`));
      const count = result.rows[0].count;
      console.log(`${table}: ${count} rows`);
    } catch (error: any) {
      console.log(`${table}: ERROR - ${error.message}`);
    }
  }
  
  process.exit(0);
}

countData();
