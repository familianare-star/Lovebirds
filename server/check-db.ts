import { db } from "./db";
import { sql } from "drizzle-orm";

async function checkDatabase() {
  try {
    const tables = await db.execute(sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log("\n=== Existing Tables ===");
    console.log(tables.rows.map((r: any) => r.table_name).join("\n"));
    console.log(`\nTotal: ${tables.rows.length} tables`);
    
    // Check if business_entities has partnership_tier_id column
    const cols = await db.execute(sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'business_entities'
      ORDER BY ordinal_position
    `);
    
    console.log("\n=== business_entities columns ===");
    console.log(cols.rows.map((r: any) => r.column_name).join(", "));
    
  } catch (error) {
    console.error("Error:", error);
  } finally {
    process.exit(0);
  }
}

checkDatabase();
