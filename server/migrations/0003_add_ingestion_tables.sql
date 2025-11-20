-- Add Google Places ingestion tracking tables
-- This migration is idempotent and can be run multiple times safely

-- Places Ingestion Jobs table
CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  city_name VARCHAR(100) NOT NULL,
  city_state VARCHAR(2) NOT NULL,
  category_id VARCHAR NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' NOT NULL,
  total_results INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  retry_count INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT ingestion_jobs_category_id_fkey 
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- Ingestion Results table  
CREATE TABLE IF NOT EXISTS ingestion_results (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id VARCHAR NOT NULL,
  place_id VARCHAR(200) NOT NULL,
  place_name VARCHAR(300) NOT NULL,
  formatted_address VARCHAR(500),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  website_url TEXT,
  phone_number VARCHAR(50),
  rating DOUBLE PRECISION,
  user_rating_count INTEGER,
  photo_urls TEXT[],
  place_types TEXT[],
  editorial_summary TEXT,
  status VARCHAR(20) DEFAULT 'pending' NOT NULL,
  activity_id VARCHAR,
  skip_reason TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT ingestion_results_job_id_fkey 
    FOREIGN KEY (job_id) REFERENCES ingestion_jobs(id) ON DELETE CASCADE,
  CONSTRAINT ingestion_results_activity_id_fkey
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_status ON ingestion_jobs(status);
CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_category ON ingestion_jobs(category_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ingestion_jobs_city_category_unique ON ingestion_jobs(city_name, city_state, category_id);
CREATE INDEX IF NOT EXISTS idx_ingestion_results_job ON ingestion_results(job_id);
CREATE INDEX IF NOT EXISTS idx_ingestion_results_place_id ON ingestion_results(place_id);
CREATE INDEX IF NOT EXISTS idx_ingestion_results_status ON ingestion_results(status);
