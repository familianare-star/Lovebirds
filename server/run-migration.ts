import { db } from "./db";
import { sql } from "drizzle-orm";
import { readFileSync } from "fs";
import { join } from "path";

async function runMigration() {
  try {
    console.log("Reading migration file...");
    const migrationPath = join(process.cwd(), "migrations/0000_baseline.sql");
    const migrationSQL = readFileSync(migrationPath, "utf-8");
    
    console.log("Executing migration...");
    
    // Split by statement breakpoint comments and execute each statement
    const statements = migrationSQL
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith("--")); // Filter out comments and empty statements
    
    console.log(`Found ${statements.length} SQL statements to execute`);
    
    let executed = 0;
    let skipped = 0;
    
    for (const statement of statements) {
      if (!statement) continue;
      
      try {
        await db.execute(sql.raw(statement));
        executed++;
        if (executed % 10 === 0) {
          console.log(`Progress: ${executed}/${statements.length} statements executed`);
        }
      } catch (error: any) {
        // Skip if table/constraint already exists
        if (
          error.code === '42P07' || // relation already exists
          error.code === '42710' || // object already exists
          error.message?.includes('already exists')
        ) {
          skipped++;
        } else {
          console.error(`Error executing statement: ${statement.substring(0, 100)}...`);
          console.error(error);
          throw error;
        }
      }
    }
    
    console.log(`\n✅ Migration complete!`);
    console.log(`   Executed: ${executed} statements`);
    console.log(`   Skipped: ${skipped} statements (already existed)`);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

runMigration();
