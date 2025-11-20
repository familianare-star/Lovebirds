#!/bin/bash
set -e

# Production database credentials
export PGPASSWORD="npg_jcQUNP6rkY7X"
PGHOST="ep-flat-cell-adu1pknk-pooler.c-2.us-east-1.aws.neon.tech"
PGUSER="neondb_owner"
PGDATABASE="neondb"

echo "🔗 Starting import to production database with category mapping..."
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
echo "🗺️ Mapping category IDs from dev to production..."
echo "   Dev categories → Production categories:"
echo "   Active:       8e2fdd27-a290-471f-b1b6-8e657c02d1fe → 3d6f00b6-02d0-42ba-8db2-d1044b1af2e4"
echo "   Adventurous:  8f3b0c75-3b82-41b3-89cc-31f7f6cda114 → c0739ce3-0dd1-4d67-88c3-89a36223fe4d"
echo "   Cultural:     2dd53599-cb00-4c09-89f4-be5c85b12ba2 → 35e63ff0-3b60-4c80-8765-f1f95b5d7024"
echo "   Foodie:       400bfebf-657a-4db9-8ce7-fe3eda548336 → 05e84881-e563-45d2-847d-90c72dc9e607"
echo "   Relaxing:     81fad304-64ff-436b-8693-8962ee912f25 → c6771fca-1bbc-4dd6-a130-129582741ac7"
echo "   Romantic:     12c11998-fb15-4a9b-b9fa-41275d637bb2 → 5617ef46-8a37-4a1e-9bdb-c9ebf13161c3"

psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" <<EOF
-- Update category IDs in temp table to match production
UPDATE activities_temp SET category_id = '3d6f00b6-02d0-42ba-8db2-d1044b1af2e4' WHERE category_id = '8e2fdd27-a290-471f-b1b6-8e657c02d1fe'; -- Active
UPDATE activities_temp SET category_id = 'c0739ce3-0dd1-4d67-88c3-89a36223fe4d' WHERE category_id = '8f3b0c75-3b82-41b3-89cc-31f7f6cda114'; -- Adventurous
UPDATE activities_temp SET category_id = '35e63ff0-3b60-4c80-8765-f1f95b5d7024' WHERE category_id = '2dd53599-cb00-4c09-89f4-be5c85b12ba2'; -- Cultural
UPDATE activities_temp SET category_id = '05e84881-e563-45d2-847d-90c72dc9e607' WHERE category_id = '400bfebf-657a-4db9-8ce7-fe3eda548336'; -- Foodie
UPDATE activities_temp SET category_id = 'c6771fca-1bbc-4dd6-a130-129582741ac7' WHERE category_id = '81fad304-64ff-436b-8693-8962ee912f25'; -- Relaxing
UPDATE activities_temp SET category_id = '5617ef46-8a37-4a1e-9bdb-c9ebf13161c3' WHERE category_id = '12c11998-fb15-4a9b-b9fa-41275d637bb2'; -- Romantic
EOF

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
echo "📈 Activities by category:"
psql -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" <<EOF
SELECT c.name, COUNT(a.id) as count
FROM categories c
LEFT JOIN activities a ON a.category_id = c.id
GROUP BY c.name
ORDER BY c.name;
EOF

echo ""
echo "✅ Import complete!"
echo "🎉 Check your production site at lovebirds.agency - you should now see 1,698+ activities!"
