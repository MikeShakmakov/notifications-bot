# Telegram Notifications Bot - Setup Guide

## ⚠️ Fly.io Deployment: Payment Info Required

**Important:** Fly.io now requires a credit card on file, even for free tier usage. 

**Don't worry** - You won't be charged! Your bot will stay within free tier limits:
- ✅ Free: 3 shared VMs (you need 1)
- ✅ Free: 3GB storage (you need 1GB)  
- ✅ Free: 160GB bandwidth

### Add Payment Information First

1. Visit billing page:
   ```bash
   flyctl open billing
   ```
   Or go to: https://fly.io/dashboard/mikeshakmakov-gmail-com/billing

2. Add a credit card (required but won't be charged for free tier usage)

3. Run deployment script:
   ```bash
   ./deploy.sh
   ```

---

## Prerequisites

1. **Create a Telegram Bot:**
   - Open Telegram and search for `@BotFather`
   - Send `/newbot` command
   - Follow instructions to create your bot
   - Save the bot token (format: `123456789:ABCdefGHIjklMNOpqrSTUvwxyz`)

2. **Get Telegram API Credentials (Optional but recommended):**
   - Visit [my.telegram.org](https://my.telegram.org)
   - Log in with your phone number
   - Go to "API development tools"
   - Create a new application
   - Save your API ID and API Hash

## Quick Setup

1. **Clone or download this project**

2. **Run the setup script:**
   ```bash
   node setup.js
   ```
   This will guide you through the configuration process.

3. **Start the bot:**
   ```bash
   npm start
   ```

## Manual Setup

If you prefer manual configuration:

1. **Copy environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` file with your credentials:**
   ```
   BOT_TOKEN=your_bot_token_here
   API_ID=your_api_id_here
   API_HASH=your_api_hash_here
   ```

3. **Start the bot:**
   ```bash
   npm start
   ```

## Usage

### 1. Start the bot
Send `/start` to your bot in Telegram to register.

### 2. Add channels to monitor
```
/add_channel @channelname
```
or
```
/add_channel -100123456789
```

**Finding Channel IDs:**
- Forward a message from the channel to [@userinfobot](https://t.me/userinfobot)
- The bot will show you the channel ID

### 3. Add keywords to watch
```
/add_keyword bitcoin
/add_keyword "crypto news"
/add_keyword ethereum
```

### 4. Get notifications
The bot will automatically notify you when any of your keywords appear in monitored channels.

## Advanced Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `BOT_TOKEN` | Telegram bot token from BotFather | Required |
| `API_ID` | Telegram API ID | Optional |
| `API_HASH` | Telegram API Hash | Optional |
| `CHECK_INTERVAL` | How often to check for new messages (ms) | 30000 |
| `MAX_KEYWORDS_PER_USER` | Maximum keywords per user | 50 |
| `MAX_CHANNELS_PER_USER` | Maximum channels per user | 20 |
| `LOG_LEVEL` | Logging level (error, warn, info, debug) | info |

### Database

The bot uses SQLite database stored in `./data/bot.db`. The database is automatically created on first run.

### Logs

Logs are stored in `./logs/bot.log` with automatic rotation.

## Troubleshooting

### Common Issues

1. **"Bot token is invalid"**
   - Check your bot token in `.env`
   - Make sure there are no extra spaces
   - Get a new token from @BotFather if needed

2. **"Cannot find channel"**
   - Make sure the channel ID is correct
   - The bot needs to be added to private channels
   - Use the exact format shown by @userinfobot

3. **"No notifications received"**
   - Check if keywords are correctly spelled
   - Verify the channel is active and has new messages
   - Check the bot logs for errors

### Getting Help

- Check the logs in `./logs/bot.log`
- Use `/status` command to check bot configuration
- Increase log level to `debug` in `.env` for more details

### Performance Tips

- Avoid too many keywords or channels to prevent rate limiting
- Use specific keywords rather than common words
- Monitor active channels for better results

## Security Notes

- Keep your `.env` file private and never commit it to version control
- The bot token gives full access to your bot - treat it like a password
- Regularly check who has access to your monitored channels