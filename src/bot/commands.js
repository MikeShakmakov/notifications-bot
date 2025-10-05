const logger = require('../utils/logger');
const db = require('../database/db');
const config = require('../config/config');

class Commands {
  constructor(bot) {
    this.bot = bot;
    this.setupCommands();
  }

  setupCommands() {
    // Start command
    this.bot.onText(/\/start/, async (msg) => {
      await this.handleStart(msg);
    });

    // Help command
    this.bot.onText(/\/help/, async (msg) => {
      await this.handleHelp(msg);
    });

    // Add channel command
    this.bot.onText(/\/add_channel (.+)/, async (msg, match) => {
      await this.handleAddChannel(msg, match[1]);
    });

    // Remove channel command
    this.bot.onText(/\/remove_channel (.+)/, async (msg, match) => {
      await this.handleRemoveChannel(msg, match[1]);
    });

    // List channels command
    this.bot.onText(/\/list_channels/, async (msg) => {
      await this.handleListChannels(msg);
    });

    // Add keyword command
    this.bot.onText(/\/add_keyword (.+)/, async (msg, match) => {
      await this.handleAddKeyword(msg, match[1]);
    });

    // Remove keyword command
    this.bot.onText(/\/remove_keyword (.+)/, async (msg, match) => {
      await this.handleRemoveKeyword(msg, match[1]);
    });

    // List keywords command
    this.bot.onText(/\/list_keywords/, async (msg) => {
      await this.handleListKeywords(msg);
    });

    // Status command
    this.bot.onText(/\/status/, async (msg) => {
      await this.handleStatus(msg);
    });
  }


  async handleStart(msg) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const username = msg.from.username;

    try {
      await db.createUser(userId, username);
      
      const welcomeMessage = `
🤖 *Welcome to Notifications Bot!*

I help you monitor Telegram channels and notify you when specific keywords are mentioned.

*Available Commands:*
/add_channel <channel_id> - Add a channel to monitor
/remove_channel <channel_id> - Remove a channel
/list_channels - Show monitored channels
/add_keyword <keyword> - Add a keyword to watch
/remove_keyword <keyword> - Remove a keyword
/list_keywords - Show your keywords
/status - Show bot status
/help - Show this help message

*Getting Started:*
1. Add channels you want to monitor using /add_channel
2. Add keywords you want to be notified about using /add_keyword
3. I'll send you notifications when keywords are found in messages!

*Note:* To get a channel ID, you can forward a message from the channel to @userinfobot
      `;

      await this.bot.sendMessage(chatId, welcomeMessage, { parse_mode: 'Markdown' });
      logger.info(`User ${userId} (${username}) started the bot`);
    } catch (error) {
      logger.error('Error in start command:', error);
      await this.bot.sendMessage(chatId, 'Sorry, there was an error starting the bot. Please try again.');
    }
  }

  async handleHelp(msg) {
    const chatId = msg.chat.id;

    const helpMessage = `
*Bot Commands Help*

*Channel Management:*
/add_channel <channel_id> - Add a channel to monitor
/remove_channel <channel_id> - Remove a channel from monitoring
/list_channels - Show all channels you're monitoring

*Keyword Management:*
/add_keyword <keyword> - Add a keyword to watch for
/remove_keyword <keyword> - Remove a keyword
/list_keywords - Show all your keywords

*Information:*
/status - Show bot status and statistics
/help - Show this help message

*Tips:*
• Keywords are case-insensitive by default
• You can monitor up to ${config.maxChannelsPerUser || 20} channels
• You can have up to ${config.maxKeywordsPerUser || 50} keywords
• Use quotes for multi-word keywords: /add_keyword "crypto news"

*Getting Channel IDs:*
1\\. Forward a message from the channel to @userinfobot
2\\. The bot will show you the channel ID (usually starts with -100)
  `.trim();

    try {
      await this.bot.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });
    } catch (error) {
      // If Markdown fails, send as plain text
      logger.warn('Markdown parsing failed for help message, sending as plain text');
      const plainHelpMessage = helpMessage.replace(/\*/g, '').replace(/\\/g, '');
      await this.bot.sendMessage(chatId, plainHelpMessage);
    }
  }

  async handleAddChannel(msg, channelInput) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
      const user = await db.getUser(userId);
      if (!user) {
        await this.bot.sendMessage(chatId, 'Please use /start first to initialize your account.');
        return;
      }

      // Check channel limit
      const userChannels = await db.getUserChannels(user.id);
      if (userChannels.length >= config.maxChannelsPerUser) {
        await this.bot.sendMessage(chatId, `You've reached the maximum number of channels (${config.maxChannelsPerUser}). Remove some channels first.`);
        return;
      }

      // Clean channel ID (remove @ symbol if present)
      const channelId = channelInput.startsWith('@') ? channelInput.slice(1) : channelInput;
      
      await db.addChannel(user.id, channelId);
      
      await this.bot.sendMessage(chatId, `✅ Channel \`${channelId}\` added successfully! I'll monitor it for your keywords.`, { parse_mode: 'Markdown' });
      logger.info(`User ${userId} added channel ${channelId}`);
    } catch (error) {
      logger.error('Error adding channel:', error);
      await this.bot.sendMessage(chatId, 'Error adding channel. Please check the channel ID and try again.');
    }
  }

  async handleRemoveChannel(msg, channelInput) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
      const user = await db.getUser(userId);
      if (!user) {
        await this.bot.sendMessage(chatId, 'Please use /start first to initialize your account.');
        return;
      }

      const channelId = channelInput.startsWith('@') ? channelInput.slice(1) : channelInput;
      const result = await db.removeChannel(user.id, channelId);
      
      if (result.changes > 0) {
        await this.bot.sendMessage(chatId, `✅ Channel \`${channelId}\` removed successfully!`, { parse_mode: 'Markdown' });
        logger.info(`User ${userId} removed channel ${channelId}`);
      } else {
        await this.bot.sendMessage(chatId, 'Channel not found in your monitoring list.');
      }
    } catch (error) {
      logger.error('Error removing channel:', error);
      await this.bot.sendMessage(chatId, 'Error removing channel. Please try again.');
    }
  }

  async handleListChannels(msg) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
      const user = await db.getUser(userId);
      if (!user) {
        await this.bot.sendMessage(chatId, 'Please use /start first to initialize your account.');
        return;
      }

      const channels = await db.getUserChannels(user.id);
      
      if (channels.length === 0) {
        await this.bot.sendMessage(chatId, 'You are not monitoring any channels yet. Use /add_channel to add one.');
        return;
      }

      let message = `📋 *Your Monitored Channels (${channels.length}/${config.maxChannelsPerUser}):*\n\n`;
      
      channels.forEach((channel, index) => {
        const name = channel.channel_name ? ` (${channel.channel_name})` : '';
        message += `${index + 1}. \`${channel.channel_id}\`${name}\n`;
      });

      await this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    } catch (error) {
      logger.error('Error listing channels:', error);
      await this.bot.sendMessage(chatId, 'Error retrieving channels list.');
    }
  }

  async handleAddKeyword(msg, keywordInput) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
      const user = await db.getUser(userId);
      if (!user) {
        await this.bot.sendMessage(chatId, 'Please use /start first to initialize your account.');
        return;
      }

      // Check keyword limit
      const userKeywords = await db.getUserKeywords(user.id);
      if (userKeywords.length >= config.maxKeywordsPerUser) {
        await this.bot.sendMessage(chatId, `You've reached the maximum number of keywords (${config.maxKeywordsPerUser}). Remove some keywords first.`);
        return;
      }

      // Clean keyword (remove quotes if present)
      const keyword = keywordInput.replace(/^["']|["']$/g, '').trim();
      
      if (keyword.length === 0) {
        await this.bot.sendMessage(chatId, 'Keyword cannot be empty.');
        return;
      }

      await db.addKeyword(user.id, keyword);
      
      await this.bot.sendMessage(chatId, `✅ Keyword "${keyword}" added successfully!`);
      logger.info(`User ${userId} added keyword: ${keyword}`);
    } catch (error) {
      logger.error('Error adding keyword:', error);
      if (error.message.includes('UNIQUE constraint')) {
        await this.bot.sendMessage(chatId, 'This keyword is already in your list.');
      } else {
        await this.bot.sendMessage(chatId, 'Error adding keyword. Please try again.');
      }
    }
  }

  async handleRemoveKeyword(msg, keywordInput) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
      const user = await db.getUser(userId);
      if (!user) {
        await this.bot.sendMessage(chatId, 'Please use /start first to initialize your account.');
        return;
      }

      const keyword = keywordInput.replace(/^["']|["']$/g, '').trim();
      const result = await db.removeKeyword(user.id, keyword);
      
      if (result.changes > 0) {
        await this.bot.sendMessage(chatId, `✅ Keyword "${keyword}" removed successfully!`);
        logger.info(`User ${userId} removed keyword: ${keyword}`);
      } else {
        await this.bot.sendMessage(chatId, 'Keyword not found in your list.');
      }
    } catch (error) {
      logger.error('Error removing keyword:', error);
      await this.bot.sendMessage(chatId, 'Error removing keyword. Please try again.');
    }
  }

  async handleListKeywords(msg) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
      const user = await db.getUser(userId);
      if (!user) {
        await this.bot.sendMessage(chatId, 'Please use /start first to initialize your account.');
        return;
      }

      const keywords = await db.getUserKeywords(user.id);
      
      if (keywords.length === 0) {
        await this.bot.sendMessage(chatId, 'You don\'t have any keywords set. Use /add_keyword to add one.');
        return;
      }

      let message = `🔍 *Your Keywords (${keywords.length}/${config.maxKeywordsPerUser}):*\n\n`;
      
      keywords.forEach((keyword, index) => {
        const sensitivity = keyword.case_sensitive ? ' (case-sensitive)' : '';
        message += `${index + 1}. "${keyword.keyword}"${sensitivity}\n`;
      });

      await this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    } catch (error) {
      logger.error('Error listing keywords:', error);
      await this.bot.sendMessage(chatId, 'Error retrieving keywords list.');
    }
  }

  async handleStatus(msg) {
    const chatId = msg.chat.id;
    const userId = msg.from.id;

    try {
      const user = await db.getUser(userId);
      if (!user) {
        await this.bot.sendMessage(chatId, 'Please use /start first to initialize your account.');
        return;
      }

      const channels = await db.getUserChannels(user.id);
      const keywords = await db.getUserKeywords(user.id);
      const recentNotifications = await db.getRecentNotifications(user.id, 5);

      const status = `
📊 *Bot Status*

*Your Configuration:*
• Channels monitored: ${channels.length}/${config.maxChannelsPerUser}
• Keywords watching: ${keywords.length}/${config.maxKeywordsPerUser}
• Recent notifications: ${recentNotifications.length}

*Bot Settings:*
• Check interval: ${config.checkInterval / 1000}s
• Status: 🟢 Active

*Account Info:*
• User ID: ${user.telegram_id}
• Registered: ${new Date(user.created_at).toLocaleDateString()}
      `;

      await this.bot.sendMessage(chatId, status, { parse_mode: 'Markdown' });
    } catch (error) {
      logger.error('Error getting status:', error);
      await this.bot.sendMessage(chatId, 'Error retrieving status.');
    }
  }
}

module.exports = Commands;