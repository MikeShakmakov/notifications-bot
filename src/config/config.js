require('dotenv').config();

module.exports = {
  botToken: process.env.BOT_TOKEN,
  apiId: process.env.API_ID,
  apiHash: process.env.API_HASH,
  dbPath: process.env.DB_PATH || './data/bot.db',
  checkInterval: parseInt(process.env.CHECK_INTERVAL) || 30000,
  maxKeywordsPerUser: parseInt(process.env.MAX_KEYWORDS_PER_USER) || 50,
  maxChannelsPerUser: parseInt(process.env.MAX_CHANNELS_PER_USER) || 20,
  
  // Validate required environment variables
  validate() {
    const required = ['BOT_TOKEN'];
    const missing = required.filter(key => !process.env[key]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
  }
};