#!/bin/bash

echo "🤖 Starting Telegram Notifications Bot..."

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  No .env file found. Running setup..."
    node setup.js
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Create directories if they don't exist
mkdir -p data logs

echo "🚀 Starting bot..."
npm start