-- Add image_url column to prospect_businesses table
ALTER TABLE prospect_businesses ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);

-- Add image_url column to suggestions table
ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS image_url VARCHAR(500);
