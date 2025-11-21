-- Clean Production Database - Remove Duplicate Activities
-- Copy and paste this entire SQL into the Database tool

-- Step 1: Count current activities
SELECT 'Current total activities:' as message, COUNT(*) as count FROM activities;

-- Step 2: Count duplicate groups
SELECT 'Duplicate groups found:' as message, COUNT(*) as count
FROM (
  SELECT title, location, COUNT(*) as cnt
  FROM activities
  GROUP BY title, location
  HAVING COUNT(*) > 1
) duplicates;

-- Step 3: Delete duplicates (keeps oldest copy based on ID)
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
  AND duplicates_cte.rn > 1;

-- Step 4: Show final count
SELECT 'Activities after cleanup:' as message, COUNT(*) as count FROM activities;
