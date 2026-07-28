#!/usr/bin/env bash
# BPMS Google Apps Script Clasp Deploy Script

set -e

echo "🚀 Deploying BPMS Backend to Google Apps Script..."
cd backend

if ! command -v clasp &> /dev/null
then
    echo "❌ clasp CLI could not be found. Please install with: npm install -g @google/clasp"
    exit 1
fi

echo "📦 Pushing source files..."
clasp push --force

echo "✅ Deployment complete!"
