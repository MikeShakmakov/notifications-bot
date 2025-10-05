#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => {
    rl.question(query, resolve);
  });
}

async function setup() {
  console.log('🤖 Telegram Notifications Bot Setup\n');
  console.log('This script will help you configure your bot.\n');

  console.log('📋 You will need:');
  console.log('1. Bot Token from @BotFather');
  console.log('2. Telegram API ID and Hash from https://my.telegram.org\n');

  const botToken = await question('Enter your Bot Token: ');
  
  if (!botToken || !botToken.includes(':')) {
    console.log('❌ Invalid bot token format. Please get a valid token from @BotFather');
    process.exit(1);
  }

  console.log('\n✅ Bot token looks good!\n');

  const useApi = await question('Do you want to configure Telegram API for advanced monitoring? (y/n): ');
  
  let apiId = '';
  let apiHash = '';
  
  if (useApi.toLowerCase() === 'y') {
    apiId = await question('Enter your API ID: ');
    apiHash = await question('Enter your API Hash: ');
  }

  // Create .env file
  const envContent = `# Telegram Bot Configuration
BOT_TOKEN=${botToken}
API_ID=${apiId}
API_HASH=${apiHash}

# Database
DB_PATH=./data/bot.db

# Logging
LOG_LEVEL=info
LOG_FILE=./logs/bot.log

# Bot Settings
CHECK_INTERVAL=30000
MAX_KEYWORDS_PER_USER=50
MAX_CHANNELS_PER_USER=20
`;

  fs.writeFileSync('.env', envContent);
  
  // Create necessary directories
  const dirs = ['data', 'logs'];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });

  console.log('\n✅ Configuration saved to .env');
  console.log('✅ Created data and logs directories');
  console.log('\n🚀 Setup complete! You can now run:');
  console.log('   npm start');
  
  rl.close();
}

setup().catch(error => {
  console.error('❌ Setup failed:', error);
  process.exit(1);
});