import { Pool } from 'pg';

/**
 * Clone catalog data from development to production
 * This copies core business data (categories, activities, packages, gifts)
 * but NOT user data (users, sessions, favorites, purchases)
 */

interface TableConfig {
  name: string;
  displayName: string;
}

// Tables to copy - in dependency order
// Only core catalog data, no user-specific data
const CATALOG_TABLES: TableConfig[] = [
  { name: 'categories', displayName: 'Categories' },
  { name: 'partnership_tiers', displayName: 'Partnership Tiers' },
  { name: 'activities', displayName: 'Activities' },
  { name: 'packages', displayName: 'Packages' },
  { name: 'challenges', displayName: 'Challenges' },
  { name: 'badges', displayName: 'Badges' },
];

async function cloneCatalog(dryRun: boolean = true) {
  const sourceUrl = process.env.SOURCE_DB_URL || process.env.DATABASE_URL;
  const targetUrl = process.env.TARGET_DB_URL;

  if (!sourceUrl) {
    throw new Error('SOURCE_DB_URL or DATABASE_URL must be set');
  }
  if (!targetUrl) {
    throw new Error('TARGET_DB_URL must be set');
  }

  console.log('\n🔄 Catalog Data Migration Tool');
  console.log('================================\n');
  console.log(`Mode: ${dryRun ? '🔍 DRY RUN (no changes)' : '✍️  EXECUTE (will modify production)'}`);
  console.log(`Source: ${sourceUrl.split('@')[1]?.split('/')[0] || 'unknown'}`);
  console.log(`Target: ${targetUrl.split('@')[1]?.split('/')[0] || 'unknown'}\n`);

  const sourcePool = new Pool({ connectionString: sourceUrl });
  const targetPool = new Pool({ connectionString: targetUrl });

  try {
    // Collect statistics
    const stats: { [key: string]: { source: number; target: number } } = {};

    console.log('📊 Analyzing data...\n');

    for (const table of CATALOG_TABLES) {
      // Count source records
      const sourceResult = await sourcePool.query(`SELECT COUNT(*) FROM ${table.name}`);
      const sourceCount = parseInt(sourceResult.rows[0].count);

      // Count target records
      const targetResult = await targetPool.query(`SELECT COUNT(*) FROM ${table.name}`);
      const targetCount = parseInt(targetResult.rows[0].count);

      stats[table.name] = { source: sourceCount, target: targetCount };

      console.log(`${table.displayName.padEnd(25)} Source: ${sourceCount.toString().padStart(4)}  →  Target: ${targetCount.toString().padStart(4)}`);
    }

    if (dryRun) {
      console.log('\n✅ Dry run complete. No changes made.');
      console.log('To execute the migration, run with --execute flag\n');
      return;
    }

    // Execute migration
    console.log('\n⚠️  Starting migration...\n');

    const targetClient = await targetPool.connect();

    try {
      await targetClient.query('BEGIN');

      for (const table of CATALOG_TABLES) {
        if (stats[table.name].source === 0) {
          console.log(`⏭️  Skipping ${table.displayName} (no source data)`);
          continue;
        }

        console.log(`📦 Copying ${table.displayName}...`);

        // Get all data from source
        const sourceData = await sourcePool.query(`SELECT * FROM ${table.name}`);
        
        if (sourceData.rows.length === 0) {
          console.log(`   ⏭️  No data to copy`);
          continue;
        }

        // Clear target table
        await targetClient.query(`TRUNCATE TABLE ${table.name} CASCADE`);

        // Get column names
        const columns = Object.keys(sourceData.rows[0]);
        const columnList = columns.join(', ');
        const valuePlaceholders = columns.map((_, i) => `$${i + 1}`).join(', ');

        // Insert each row
        let insertedCount = 0;
        for (const row of sourceData.rows) {
          const values = columns.map(col => row[col]);
          await targetClient.query(
            `INSERT INTO ${table.name} (${columnList}) VALUES (${valuePlaceholders})`,
            values
          );
          insertedCount++;
        }

        console.log(`   ✅ Copied ${insertedCount} records`);
      }

      await targetClient.query('COMMIT');
      console.log('\n🎉 Migration completed successfully!\n');

    } catch (error) {
      await targetClient.query('ROLLBACK');
      throw error;
    } finally {
      targetClient.release();
    }

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    throw error;
  } finally {
    await sourcePool.end();
    await targetPool.end();
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const dryRun = !args.includes('--execute');

cloneCatalog(dryRun)
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
