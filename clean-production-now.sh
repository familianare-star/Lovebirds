#!/bin/bash

echo "🧹 Cleaning Production Database Duplicates"
echo "==========================================="
echo ""

# Count current activities
echo "📊 Counting current activities..."
psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM activities;"

# Count duplicate groups
echo "📊 Counting duplicate groups..."
psql "$DATABASE_URL" -t -c "
SELECT COUNT(*) 
FROM (
  SELECT title, location, COUNT(*) as cnt
  FROM activities
  GROUP BY title, location
  HAVING COUNT(*) > 1
) duplicates;"

echo ""
echo "🗑️  Deleting duplicates (keeping oldest copy)..."

# Delete duplicates
psql "$DATABASE_URL" -c "
WITH duplicates_cte AS (
  SELECT 
    id,
    title,
    location,
    ROW_NUMBER() OVER (
      PARTITION BY title, location 
      ORDER BY id ASC
    ) as rn
  FROM activities
)
DELETE FROM activities
USING duplicates_cte
WHERE activities.id = duplicates_cte.id
  AND duplicates_cte.rn > 1;"

echo ""
echo "✅ Final count:"
psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM activities;"

echo ""
echo "🎉 Cleanup complete!"
