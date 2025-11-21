#!/bin/bash

# Simple script to clean production duplicates
# Just run: bash scripts/run-cleanup.sh

echo "🧹 Starting production database cleanup..."
echo ""

# Get production DATABASE_URL from Replit secrets
if [ -z "$DATABASE_URL" ]; then
  echo "❌ Error: DATABASE_URL not found in environment"
  exit 1
fi

# Run the cleanup script
PRODUCTION_DATABASE_URL="$DATABASE_URL" npm run tsx scripts/clean-production-duplicates.ts
