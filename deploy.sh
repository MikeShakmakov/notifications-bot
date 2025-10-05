#!/bin/bash

# Fly.io Deployment Script for Telegram Notifications Bot

echo "🚀 Deploying Telegram Notifications Bot to Fly.io"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Check if flyctl is installed
if ! command -v flyctl &> /dev/null; then
    echo "❌ Fly CLI not found. Installing..."
    curl -L https://fly.io/install.sh | sh
    echo ""
    echo "⚠️  Please run this script again after installing Fly CLI"
    echo "   You may need to restart your terminal or run: export FLYCTL_INSTALL=\"$HOME/.fly\""
    exit 1
fi

echo "✅ Fly CLI found"
echo ""

# Check if user is logged in
if ! flyctl auth whoami &> /dev/null; then
    echo "📝 Logging in to Fly.io..."
    flyctl auth login
    echo ""
fi

echo "✅ Authenticated"
echo ""

# Check if app exists on Fly.io
echo "🔍 Checking if app exists on Fly.io..."
APP_NAME=$(grep 'app = ' fly.toml 2>/dev/null | cut -d'"' -f2)

if [ -z "$APP_NAME" ]; then
    APP_NAME="notifications-bot"
fi

if ! flyctl status -a "$APP_NAME" &> /dev/null; then
    echo "📦 App doesn't exist yet. Creating app on Fly.io..."
    flyctl apps create "$APP_NAME"
    echo "✅ App created"
    echo ""
else
    echo "✅ App already exists"
    echo ""
fi

# Check if volume exists
echo "📦 Checking for persistent volume..."
VOLUME_EXISTS=$(flyctl volumes list -a "$APP_NAME" 2>/dev/null | grep bot_data)

if [ -z "$VOLUME_EXISTS" ]; then
    echo "Creating persistent volume for SQLite database..."
    REGION=$(grep 'primary_region' fly.toml | cut -d'"' -f2)
    
    if [ -z "$REGION" ]; then
        REGION="iad"
    fi
    
    flyctl volumes create bot_data --size 1 --region "$REGION" -a "$APP_NAME"
    echo "✅ Volume created"
    echo ""
else
    echo "✅ Volume already exists"
    echo ""
fi

# Check if BOT_TOKEN is set
echo "🔐 Checking for BOT_TOKEN secret..."
if ! flyctl secrets list -a "$APP_NAME" 2>/dev/null | grep -q "BOT_TOKEN"; then
    echo ""
    echo "⚠️  BOT_TOKEN not set!"
    echo ""
    read -p "Enter your Telegram Bot Token: " BOT_TOKEN
    
    if [ -z "$BOT_TOKEN" ]; then
        echo "❌ Bot token cannot be empty"
        exit 1
    fi
    
    flyctl secrets set BOT_TOKEN="$BOT_TOKEN" -a "$APP_NAME"
    echo "✅ BOT_TOKEN set"
    echo ""
else
    echo "✅ BOT_TOKEN already configured"
    echo ""
fi

# Deploy
echo "🚀 Deploying application..."
flyctl deploy -a "$APP_NAME"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Deployment complete!"
echo ""
echo "📊 View logs:    flyctl logs -a $APP_NAME"
echo "📈 Check status: flyctl status -a $APP_NAME"
echo "🌐 Dashboard:    flyctl dashboard -a $APP_NAME"
echo ""
echo "Your bot should now be running 24/7 on Fly.io! 🎉"
