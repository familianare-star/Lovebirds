import { db } from "./db";
import { sql } from "drizzle-orm";

async function addConstraint() {
  try {
    console.log("Checking for duplicate replit_sub values...");
    
    // Check for duplicates
    const duplicates = await db.execute(sql`
      SELECT replit_sub, COUNT(*) as count 
      FROM users 
      WHERE replit_sub IS NOT NULL
      GROUP BY replit_sub 
      HAVING COUNT(*) > 1
    `);
    
    if (duplicates.rows.length > 0) {
      console.error("ERROR: Found duplicate replit_sub values:");
      console.error(duplicates.rows);
      console.error("Please resolve duplicates before adding unique constraint");
      process.exit(1);
    }
    
    console.log("No duplicates found. Adding unique constraint...");
    
    // Try to add the constraint (will succeed if it doesn't exist, fail silently if it does)
    await db.execute(sql`
      ALTER TABLE users 
      ADD CONSTRAINT users_replit_sub_unique UNIQUE (replit_sub)
    `);
    
    console.log("✅ Successfully added users_replit_sub_unique constraint");
  } catch (error: any) {
    if (error.code === '42P07' || error.message?.includes('already exists')) {
      console.log("✅ Constraint already exists (this is fine)");
    } else {
      console.error("❌ Error adding constraint:", error);
      throw error;
    }
  } finally {
    process.exit(0);
  }
}

addConstraint();
