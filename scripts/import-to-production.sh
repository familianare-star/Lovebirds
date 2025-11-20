#!/bin/bash
set -e

# Production database credentials
export PGPASSWORD="npg_jcQUNP6rkY7X"
PGHOST="ep-flat-cell-adu1pknk-pooler.c-2.us-east-1.aws.neon.tech"
PGUSER="neondb_owner"
PGDATABASE="neondb"

echo "🔗 Starting import to production database..."
echo "📊 Current state:"
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -c "SELECT COUNT(*) as before_import FROM activities;"

echo ""
echo "📁 Creating temporary import table..."
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" <<EOF
-- Create temporary table with CSV structure
DROP TABLE IF EXISTS activities_temp CASCADE;
CREATE TABLE activities_temp (
  id VARCHAR,
  title VARCHAR(200),
  description TEXT,
  category_id VARCHAR,
  street VARCHAR(200),
  city VARCHAR(100),
  state VARCHAR(2),
  zip_code VARCHAR(10),
  location VARCHAR(200),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  website VARCHAR(500),
  image_url VARCHAR(500),
  image_urls TEXT[],
  price_range VARCHAR(20),
  time_of_day VARCHAR(20),
  duration VARCHAR(20),
  featured BOOLEAN,
  featured_until TIMESTAMP,
  is_paid BOOLEAN,
  price INTEGER,
  business_entity_id VARCHAR,
  prospect_business_id VARCHAR,
  revenue_share_percent INTEGER,
  status VARCHAR(20),
  submitted_by_user_id VARCHAR,
  approved_by_user_id VARCHAR,
  published_at TIMESTAMP,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
EOF

echo "📥 Loading CSV data into temp table..."
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -c "\COPY activities_temp FROM '/tmp/activities_export.csv' WITH (FORMAT csv, HEADER true, DELIMITER ',');"

echo "✅ CSV loaded. Row count in temp table:"
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -t -c "SELECT COUNT(*) FROM activities_temp;"

echo ""
echo "🔄 Inserting activities into production table (skipping duplicates)..."
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" <<EOF
INSERT INTO activities (
  id, title, description, category_id, street, city, state, zip_code,
  location, latitude, longitude, website, image_url, image_urls,
  price_range, time_of_day, duration, featured, featured_until,
  is_paid, price, business_entity_id, prospect_business_id,
  revenue_share_percent, status, submitted_by_user_id, approved_by_user_id,
  published_at, created_at, updated_at
)
SELECT 
  id, title, description, category_id, street, city, state, zip_code,
  location, latitude, longitude, website, image_url, image_urls,
  price_range, time_of_day, duration, 
  COALESCE(featured, false), 
  featured_until,
  COALESCE(is_paid, false), 
  price, business_entity_id, prospect_business_id,
  revenue_share_percent, 
  COALESCE(status, 'approved'), 
  submitted_by_user_id, approved_by_user_id,
  published_at, 
  COALESCE(created_at, NOW()), 
  COALESCE(updated_at, NOW())
FROM activities_temp
ON CONFLICT (id) DO NOTHING;
EOF

echo ""
echo "🧹 Cleaning up temp table..."
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" -c "DROP TABLE activities_temp;"

echo ""
echo "📊 Final state:"
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" <<EOF
SELECT 
  COUNT(*) as total_activities,
  COUNT(*) FILTER (WHERE status = 'approved') as approved_activities,
  COUNT(*) FILTER (WHERE featured = true) as featured_activities
FROM activities;
EOF

echo ""
echo "✅ Import complete!"
echo "🎉 Check your production site at lovebirds.agency!"
