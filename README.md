# Telegram Notifications Bot

A Telegram bot that monitors muted channels and sends keyword-based notifications to users.

## Features

- Monitor multiple Telegram channels (even muted ones)
- Keyword-based filtering and notifications
- User management and preferences
- SQLite database for storing configurations
- Logging and error handling

## Setup

1. **Create a Telegram Bot:**
   - Message [@BotFather](https://t.me/botfather) on Telegram
   - Use `/newbot` command to create a new bot
   - Copy the bot token

2. **Get your Telegram API credentials:**
   - Go to [my.telegram.org](https://my.telegram.org)
   - Log in and create a new application
   - Copy API ID and API Hash

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Configure environment variables:**
   - Copy `.env.example` to `.env`
   - Fill in your bot token and API credentials

5. **Run the bot:**
   ```bash
   npm start
   ```

## Usage

### Bot Commands

- `/start` - Initialize the bot and register as user
- `/add_channel <channel_id>` - Add a channel to monitor
- `/remove_channel <channel_id>` - Remove a channel from monitoring
- `/add_keyword <keyword>` - Add a keyword to watch for
- `/remove_keyword <keyword>` - Remove a keyword
- `/list_keywords` - Show all your keywords
- `/list_channels` - Show all monitored channels
- `/help` - Show help message

### Getting Channel ID

To get a channel ID:
1. Add the bot to the channel as an admin (with read messages permission)
2. Forward a message from the channel to [@userinfobot](https://t.me/userinfobot)
3. The bot will show the channel ID

## Project Structure

```
src/
├── index.js           # Main bot entry point
├── bot/
│   ├── commands.js    # Bot command handlers
│   └── monitor.js     # Channel monitoring logic
├── database/
│   └── db.js         # Database operations
├── utils/
│   └── logger.js     # Logging utility
└── config/
    └── config.js     # Configuration settings
```

## Deployment

### Deploy to Fly.io (Recommended - Free 24/7 hosting)

The easiest way to deploy:

```bash
./deploy.sh
```

Or manually:

1. Install Fly CLI: `brew install flyctl` (macOS)
2. Login: `flyctl auth login`
3. Create volume: `flyctl volumes create bot_data --size 1 --region iad`
4. Set secrets: `flyctl secrets set BOT_TOKEN=your_token_here`
5. Deploy: `flyctl deploy`

For detailed instructions, see [DEPLOY.md](DEPLOY.md)

### Benefits of Fly.io:
- ✅ Free tier (no credit card required initially)
- ✅ No auto-sleep - runs 24/7
- ✅ Persistent storage for SQLite
- ✅ Easy deployment with Docker
- ✅ Global edge network

## License

MIT