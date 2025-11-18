-- Migration: Add user status and wishlist columns
-- Date: 2024-11-18
-- Description: Adds wishlist_share_token, is_active, deactivated_at, and suspended_at columns to users table

-- Add wishlist_share_token column for shareable wishlist functionality
ALTER TABLE users ADD COLUMN IF NOT EXISTS wishlist_share_token VARCHAR UNIQUE DEFAULT gen_random_uuid();

-- Add is_active column for account status management
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true NOT NULL;

-- Add deactivated_at timestamp for tracking when accounts are deactivated
ALTER TABLE users ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMP;

-- Add suspended_at timestamp for tracking when accounts are suspended
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMP;
