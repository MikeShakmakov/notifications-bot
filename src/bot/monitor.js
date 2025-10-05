const logger = require('../utils/logger');
const db = require('../database/db');

class Monitor {
  constructor(bot) {
    this.bot = bot;
    this.isRunning = false;
    this.intervalId = null;
    this.lastCheckedMessageIds = new Map(); // channelId -> lastMessageId
  }

  start(checkInterval = 30000) {
    if (this.isRunning) {
      logger.warn('Monitor is already running');
      return;
    }

    this.isRunning = true;
    logger.info(`Starting channel monitor with ${checkInterval}ms interval`);
    
    // Initial check
    this.checkChannels();
    
    // Set up periodic checks
    this.intervalId = setInterval(() => {
      this.checkChannels();
    }, checkInterval);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    logger.info('Channel monitor stopped');
  }

  async checkChannels() {
    try {
      // Get all channels that need monitoring
      const channels = await db.getAllChannels();
      
      if (channels.length === 0) {
        return;
      }

      logger.debug(`Checking ${channels.length} channels for new messages`);

      for (const channel of channels) {
        await this.checkChannelForNewMessages(channel.channel_id);
        // Small delay between channel checks to avoid rate limiting
        await this.sleep(1000);
      }
    } catch (error) {
      logger.error('Error in checkChannels:', error);
    }
  }

  async checkChannelForNewMessages(channelId) {
    try {
      // For this implementation, we'll simulate message checking
      // In a real implementation, you would use Telegram API to get recent messages
      
      // Get users monitoring this channel
      const sql = `
        SELECT DISTINCT u.telegram_id, u.id as user_id 
        FROM users u 
        JOIN channels c ON u.id = c.user_id 
        WHERE c.channel_id = ? AND u.is_active = 1
      `;
      const users = await db.all(sql, [channelId]);

      if (users.length === 0) {
        return;
      }

      // Simulate getting recent messages (you would implement actual Telegram API calls here)
      const recentMessages = await this.getRecentMessages(channelId);

      for (const message of recentMessages) {
        await this.processMessage(message, users, channelId);
      }
    } catch (error) {
      logger.error(`Error checking channel ${channelId}:`, error);
    }
  }

  async getRecentMessages(channelId) {
    // This is a placeholder function
    // In a real implementation, you would use the Telegram API to fetch recent messages
    // For now, we'll return an empty array
    
    // You would implement something like:
    // const messages = await telegramClient.getHistory(channelId, { limit: 10 });
    // return messages.filter(msg => msg.id > this.lastCheckedMessageIds.get(channelId) || 0);
    
    return [];
  }

  async processMessage(message, users, channelId) {
    try {
      const messageText = message.message || '';
      const messageId = message.id;

      for (const user of users) {
        // Get user's keywords
        const keywords = await db.getUserKeywords(user.user_id);
        
        // Check if any keyword matches
        const matchedKeywords = this.findMatchingKeywords(messageText, keywords);
        
        if (matchedKeywords.length > 0) {
          await this.sendNotification(user.telegram_id, channelId, messageId, messageText, matchedKeywords);
          
          // Log the notification
          for (const keyword of matchedKeywords) {
            await db.addNotification(user.user_id, channelId, messageId, messageText, keyword);
          }
        }
      }

      // Update last checked message ID
      this.lastCheckedMessageIds.set(channelId, Math.max(
        this.lastCheckedMessageIds.get(channelId) || 0, 
        messageId
      ));
    } catch (error) {
      logger.error('Error processing message:', error);
    }
  }

  findMatchingKeywords(messageText, keywords) {
    const matchedKeywords = [];
    
    for (const keywordObj of keywords) {
      const keyword = keywordObj.keyword;
      const caseSensitive = keywordObj.case_sensitive;
      
      const text = caseSensitive ? messageText : messageText.toLowerCase();
      const searchKeyword = caseSensitive ? keyword : keyword.toLowerCase();
      
      if (text.includes(searchKeyword)) {
        matchedKeywords.push(keyword);
      }
    }
    
    return matchedKeywords;
  }

  async sendNotification(userId, channelId, messageId, messageText, matchedKeywords) {
    try {
      const keywordList = matchedKeywords.map(k => `"${k}"`).join(', ');
      
      // Truncate long messages
      const truncatedText = messageText.length > 200 
        ? messageText.substring(0, 200) + '...' 
        : messageText;

      const notification = `
🔔 *Keyword Alert!*

*Keywords found:* ${keywordList}
*Channel:* \`${channelId}\`
*Message:* ${truncatedText}

*Time:* ${new Date().toLocaleString()}
      `;

      await this.bot.sendMessage(userId, notification, { 
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      });

      logger.info(`Notification sent to user ${userId} for keywords: ${keywordList}`);
    } catch (error) {
      logger.error(`Error sending notification to user ${userId}:`, error);
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Method to manually trigger a check (useful for testing)
  async triggerCheck() {
    if (!this.isRunning) {
      logger.warn('Cannot trigger check: monitor is not running');
      return;
    }
    
    logger.info('Manually triggered channel check');
    await this.checkChannels();
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      monitoredChannels: this.lastCheckedMessageIds.size,
      lastCheck: new Date().toISOString()
    };
  }
}

module.exports = Monitor;