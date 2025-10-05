const TelegramBot = require('node-telegram-bot-api');
const config = require('./config/config');
const logger = require('./utils/logger');
const db = require('./database/db');
const Commands = require('./bot/commands');
const Monitor = require('./bot/monitor');
const http = require('http');

class NotificationsBot {
  constructor() {
    this.bot = null;
    this.commands = null;
    this.monitor = null;
    this.isShuttingDown = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 5000; // 5 seconds
    this.healthServer = null;
  }

  async init() {
    try {
      // Validate configuration
      config.validate();
      
      // Initialize database
      await db.init();
      
      // Create bot instance
      this.bot = new TelegramBot(config.botToken, { 
        polling: true,
        request: {
          agentOptions: {
            keepAlive: true,
            family: 4
          }
        }
      });

      // Setup error handlers with recovery
      this.bot.on('polling_error', (error) => {
        logger.error('Polling error:', error);
        
        // Don't try to recover if we're shutting down
        if (this.isShuttingDown) {
          return;
        }
        
        // Handle specific error types that might be recoverable
        const errorCode = error.code;
        const errorMessage = error.message || '';
        
        // Check if it's a network error that we can recover from
        if (errorCode === 'EFATAL' || errorCode === 'ETELEGRAM' || 
            errorMessage.includes('409') || errorMessage.includes('conflict')) {
          logger.warn('Recoverable polling error detected, attempting to restart polling...');
          this.handlePollingRestart();
        } else if (errorCode === 'ECONNRESET' || errorCode === 'ETIMEDOUT' || 
                   errorCode === 'ENOTFOUND' || errorMessage.includes('network')) {
          logger.warn('Network error detected, will retry automatically...');
          // Telegram bot library will retry automatically for network errors
        } else {
          logger.error('Unrecoverable polling error, manual intervention may be required');
        }
      });

      this.bot.on('error', (error) => {
        logger.error('Bot error:', error);
        // Log but don't crash
      });

      // Initialize commands
      this.commands = new Commands(this.bot);
      
      // Initialize monitor
      this.monitor = new Monitor(this.bot);
      
      logger.info('Bot initialized successfully');
      
    } catch (error) {
      logger.error('Failed to initialize bot:', error);
      throw error;
    }
  }

  async start() {
    try {
      await this.init();
      
      // Start the monitor
      this.monitor.start(config.checkInterval);
      
      // Start health check server for Fly.io
      this.startHealthServer();
      
      logger.info('Bot started successfully');
      
      // Send startup message to console
      console.log(`
🤖 Telegram Notifications Bot Started!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ Bot is now listening for commands
✅ Channel monitoring is active
📊 Check interval: ${config.checkInterval / 1000} seconds

Commands available:
• /start - Initialize bot
• /add_channel <id> - Monitor a channel  
• /add_keyword <word> - Add notification keyword
• /help - Show all commands

Ready to notify users! 🔔
      `);

    } catch (error) {
      logger.error('Failed to start bot:', error);
      process.exit(1);
    }
  }

  startHealthServer() {
    const port = process.env.PORT || 8080;
    
    this.healthServer = http.createServer((req, res) => {
      if (req.url === '/health' || req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          status: 'ok', 
          uptime: process.uptime(),
          timestamp: new Date().toISOString()
        }));
      } else {
        res.writeHead(404);
        res.end('Not Found');
      }
    });

    this.healthServer.listen(port, () => {
      logger.info(`Health check server listening on port ${port}`);
    });
  }

  async stop() {
    try {
      if (this.monitor) {
        this.monitor.stop();
      }
      
      if (this.bot) {
        await this.bot.stopPolling();
      }
      
      if (this.healthServer) {
        this.healthServer.close();
      }
      
      if (db) {
        db.close();
      }
      
      logger.info('Bot stopped successfully');
    } catch (error) {
      logger.error('Error stopping bot:', error);
    }
  }
}

// Handle process termination gracefully
const bot = new NotificationsBot();

process.on('SIGINT', async () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  await bot.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  await bot.stop();
  process.exit(0);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Start the bot
if (require.main === module) {
  bot.start().catch(error => {
    logger.error('Failed to start bot:', error);
    process.exit(1);
  });
}

module.exports = NotificationsBot;