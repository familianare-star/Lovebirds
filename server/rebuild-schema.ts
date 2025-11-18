import { db } from "./db";
import { sql } from "drizzle-orm";

async function rebuildSchema() {
  try {
    console.log("Rebuilding database schema...");
    console.log("This will drop all tables EXCEPT users and sessions");
    console.log("");
    
    // List of tables to drop (everything except users and sessions)
    const tablesToDrop = [
      'wishlists', 'webhook_events', 'user_points', 'user_challenges',
      'user_badges', 'tip_settings', 'suggestions', 'subscriptions',
      'reviews', 'referrals', 'purchases', 'prospect_businesses',
      'points_transactions', 'partnership_tiers', 'partner_transactions',
      'partner_promo_codes', 'partner_payouts', 'partner_onboarding_sessions',
      'partner_milestones', 'partner_messages', 'partner_goals',
      'partner_documents', 'partner_contracts', 'partner_contacts',
      'partner_campaigns', 'partner_announcements', 'partner_analytics_events',
      'partner_academy_progress', 'partner_academy_content',
      'packages', 'package_favorites', 'notifications',
      'mystery_dates', 'itinerary_stops', 'itineraries',
      'gifts', 'favorites', 'couple_streaks', 'completed_dates',
      'collection_tips', 'challenges', 'categories', 'business_entities',
      'badges', 'activity_purchases', 'activity_completions',
      'activity_collections', 'activities'
    ];
    
    console.log(`Dropping ${tablesToDrop.length} tables...`);
    
    for (const table of tablesToDrop) {
      try {
        await db.execute(sql.raw(`DROP TABLE IF EXISTS ${table} CASCADE`));
        console.log(`✓ Dropped ${table}`);
      } catch (error: any) {
        console.log(`  Skipped ${table}: ${error.message}`);
      }
    }
    
    console.log("\n✅ Schema cleared successfully!");
    console.log("Users and sessions preserved.");
    console.log("\nNext steps:");
    console.log("1. Run: npx tsx server/run-migration.ts");
    console.log("2. Run: npx tsx server/seed.ts");
    
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

rebuildSchema();
