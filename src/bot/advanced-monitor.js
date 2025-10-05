// Advanced monitor implementation using Telegram Client API
// This would require additional setup with telegram client libraries

const { TelegramApi } = require('telegram');
const { StringSession } = require('telegram/sessions');
const logger = require('../utils/logger');
const db = require('../database/db');

class AdvancedMonitor {
  constructor(bot, apiId, apiHash) {
    this.bot = bot;
    this.apiId = apiId;
    this.apiHash = apiHash;
    this.client = null;
    this.isRunning = false;
    this.lastCheckedMessageIds = new Map();
  }

  async init() {
    if (!this.apiId || !this.apiHash) {
      logger.warn('Telegram API credentials not provided, using basic monitoring');
      return false;
    }

    try {
      // Initialize Telegram client for advanced monitoring
      const session = new StringSession(''); // You would save/load session
      this.client = new TelegramApi(session, this.apiId, this.apiHash, {
        connectionRetries: 5,
      });

      await this.client.start({
        phoneNumber: async () => await input.text('Phone number:'),
        password: async () => await input.text('Password:'),
        phoneCode: async () => await input.text('Code:'),
        onError: (err) => logger.error('Telegram client error:', err),
      });

      logger.info('Telegram client initialized for advanced monitoring');
      return true;
    } catch (error) {
      logger.error('Failed to initialize Telegram client:', error);
      return false;
    }
  }

  async getRecentMessages(channelId, limit = 10) {
    if (!this.client) {
      return [];
    }

    try {
      // Get the channel entity
      const channel = await this.client.getEntity(channelId);
      
      // Get recent messages
      const messages = await this.client.getMessages(channel, { 
        limit: limit,
        offsetId: this.lastCheckedMessageIds.get(channelId) || 0
      });

      return messages.filter(msg => 
        msg.message && 
        msg.id > (this.lastCheckedMessageIds.get(channelId) || 0)
      );
    } catch (error) {
      logger.error(`Error getting messages from ${channelId}:`, error);
      return [];
    }
  }

  async start() {
    const initialized = await this.init();
    if (!initialized) {
      logger.warn('Advanced monitoring not available, falling back to basic mode');
      return;
    }

    this.isRunning = true;
    this.monitorLoop();
  }

  async monitorLoop() {
    while (this.isRunning) {
      try {
        await this.checkAllChannels();
        await this.sleep(30000); // 30 second interval
      } catch (error) {
        logger.error('Error in monitor loop:', error);
        await this.sleep(5000); // Wait before retrying
      }
    }
  }

  async checkAllChannels() {
    const channels = await db.getAllChannels();
    
    for (const channel of channels) {
      const messages = await this.getRecentMessages(channel.channel_id);
      
      for (const message of messages) {
        await this.processMessage(message, channel.channel_id);
      }
      
      if (messages.length > 0) {
        const lastMessageId = Math.max(...messages.map(m => m.id));
        this.lastCheckedMessageIds.set(channel.channel_id, lastMessageId);
      }
    }
  }

  async processMessage(message, channelId) {
    // Get all users monitoring this channel
    const sql = `
      SELECT DISTINCT u.telegram_id, u.id as user_id 
      FROM users u 
      JOIN channels c ON u.id = c.user_id 
      WHERE c.channel_id = ? AND u.is_active = 1
    `;
    const users = await db.all(sql, [channelId]);

    for (const user of users) {
      const keywords = await db.getUserKeywords(user.user_id);
      const matchedKeywords = this.findMatchingKeywords(message.message, keywords);
      
      if (matchedKeywords.length > 0) {
        await this.sendNotification(
          user.telegram_id, 
          channelId, 
          message.id, 
          message.message, 
          matchedKeywords,
          message.date
        );
        
        // Log notifications
        for (const keyword of matchedKeywords) {
          await db.addNotification(
            user.user_id, 
            channelId, 
            message.id, 
            message.message, 
            keyword
          );
        }
      }
    }
  }

  findMatchingKeywords(messageText, keywords) {
    const matchedKeywords = [];
    
    for (const keywordObj of keywords) {
      const keyword = keywordObj.keyword;
      const caseSensitive = keywordObj.case_sensitive;
      
      const text = caseSensitive ? messageText : messageText.toLowerCase();
      const searchKeyword = caseSensitive ? keyword : keyword.toLowerCase();
      
      // Support regex patterns
      try {
        const regex = new RegExp(searchKeyword, caseSensitive ? 'g' : 'gi');
        if (regex.test(text)) {
          matchedKeywords.push(keyword);
        }
      } catch (error) {
        // Fall back to simple string matching
        if (text.includes(searchKeyword)) {
          matchedKeywords.push(keyword);
        }
      }
    }
    
    return matchedKeywords;
  }

  async sendNotification(userId, channelId, messageId, messageText, matchedKeywords, messageDate) {
    try {
      const keywordList = matchedKeywords.map(k => `"${k}"`).join(', ');
      const truncatedText = messageText.length > 300 
        ? messageText.substring(0, 300) + '...' 
        : messageText;

      const notification = `
🔔 *Keyword Alert!*

*Keywords:* ${keywordList}
*Channel:* \`${channelId}\`
*Time:* ${messageDate ? new Date(messageDate * 1000).toLocaleString() : 'Unknown'}

*Message:*
${truncatedText}

───────────────────
      `;

      // Add inline keyboard for quick actions
      const options = {
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [[
            { text: '🔇 Mute keyword', callback_data: `mute_${matchedKeywords[0]}` },
            { text: '📊 Stats', callback_data: 'show_stats' }
          ]]
        }
      };

      await this.bot.sendMessage(userId, notification, options);
      
      logger.info(`Advanced notification sent to user ${userId} for keywords: ${keywordList}`);
    } catch (error) {
      logger.error(`Error sending notification to user ${userId}:`, error);
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  stop() {
    this.isRunning = false;
    if (this.client) {
      this.client.disconnect();
    }
    logger.info('Advanced monitor stopped');
  }
}

module.exports = AdvancedMonitor;