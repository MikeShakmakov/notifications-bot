# Deployment Guide for Fly.io

This guide will help you deploy your Telegram Notifications Bot to Fly.io.

## Prerequisites

1. [Fly.io account](https://fly.io/app/sign-up) (free tier available)
2. Fly CLI installed
3. Your Telegram Bot Token

## Step 1: Install Fly CLI

### macOS
```bash
brew install flyctl
```

### Or using install script
```bash
curl -L https://fly.io/install.sh | sh
```

## Step 2: Login to Fly.io

```bash
flyctl auth login
```

This will open a browser window for authentication.

## Step 3: Create Fly.io App

```bash
flyctl launch
```

When prompted:
- **App name**: Choose a unique name or press Enter to use the one in `fly.toml`
- **Organization**: Select your organization
- **Region**: Choose the closest region to you (or keep default)
- **Setup PostgreSQL?**: No (we use SQLite)
- **Setup Redis?**: No
- **Deploy now?**: No (we need to set secrets first)

## Step 4: Create Persistent Volume for SQLite Database

Since SQLite needs persistent storage:

```bash
flyctl volumes create bot_data --size 1 --region iad
```

Note: Replace `iad` with your chosen region if different.

## Step 5: Set Environment Variables (Secrets)

Set your Telegram bot token:

```bash
flyctl secrets set BOT_TOKEN=your_telegram_bot_token_here
```

Optional: Set other environment variables if needed:
```bash
flyctl secrets set API_ID=your_api_id
flyctl secrets set API_HASH=your_api_hash
```

## Step 6: Deploy

```bash
flyctl deploy
```

This will:
1. Build the Docker container
2. Push it to Fly.io
3. Start your bot

## Step 7: Monitor Your Bot

### View logs
```bash
flyctl logs
```

### Check status
```bash
flyctl status
```

### Open dashboard
```bash
flyctl dashboard
```

## Managing Your Deployment

### Update environment variables
```bash
flyctl secrets set VARIABLE_NAME=value
```

### Redeploy after code changes
```bash
flyctl deploy
```

### Scale your app (if needed)
```bash
flyctl scale count 1
```

### SSH into your container
```bash
flyctl ssh console
```

### Restart your app
```bash
flyctl apps restart
```

## Troubleshooting

### Bot not responding
1. Check logs: `flyctl logs`
2. Verify secrets are set: `flyctl secrets list`
3. Check app status: `flyctl status`

### Database issues
1. Verify volume is mounted: `flyctl volumes list`
2. Check volume region matches app region
3. SSH into container and check `/app/data` directory

### Out of memory
1. Check current resources: `flyctl status`
2. Scale to larger VM: `flyctl scale vm shared-cpu-2x`

## Cost Estimation

Fly.io free tier includes:
- Up to 3 shared-cpu-1x VMs with 256MB RAM
- 3GB persistent volume storage
- 160GB outbound data transfer

Your bot should easily fit within the free tier!

## Notes

- The SQLite database is stored in the persistent volume at `/app/data`
- Logs are stored in the container (ephemeral) but also available via `flyctl logs`
- The bot uses long polling (not webhooks) so it works perfectly on Fly.io
- No auto-sleep on Fly.io free tier - your bot runs 24/7!

## Updating Your Bot

1. Make code changes locally
2. Test locally with `npm start`
3. Commit changes: `git commit -am "description"`
4. Deploy: `flyctl deploy`

That's it! Your bot is now running 24/7 on Fly.io. 🚀
