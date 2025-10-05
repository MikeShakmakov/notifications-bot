# 🚀 Quick Deploy - Fly.io

## One-Command Deploy
```bash
./deploy.sh
```

## Manual Deploy (if needed)

### 1️⃣ Install Fly CLI
```bash
brew install flyctl
```

### 2️⃣ Login
```bash
flyctl auth login
```

### 3️⃣ Create Volume
```bash
flyctl volumes create bot_data --size 1 --region iad
```

### 4️⃣ Set Bot Token
```bash
flyctl secrets set BOT_TOKEN=your_telegram_bot_token
```

### 5️⃣ Deploy
```bash
flyctl deploy
```

## Useful Commands

```bash
# View logs
flyctl logs

# Check status
flyctl status

# Open dashboard
flyctl dashboard

# Restart bot
flyctl apps restart

# Update secret
flyctl secrets set BOT_TOKEN=new_token

# SSH into container
flyctl ssh console

# Scale (if needed)
flyctl scale vm shared-cpu-2x

# Check volume
flyctl volumes list
```

## Troubleshooting

**Bot not responding?**
```bash
flyctl logs
flyctl status
flyctl secrets list
```

**Update code?**
```bash
git commit -am "updates"
flyctl deploy
```

**Database issues?**
```bash
flyctl ssh console
ls -la /app/data/
```

## Support

- Full guide: [DEPLOY.md](DEPLOY.md)
- Summary: [DEPLOYMENT_SUMMARY.md](DEPLOYMENT_SUMMARY.md)
- Fly.io docs: https://fly.io/docs
