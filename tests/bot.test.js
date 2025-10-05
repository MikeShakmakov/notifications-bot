const NotificationsBot = require('../src/index');
const db = require('../src/database/db');

describe('NotificationsBot', () => {
  let bot;

  beforeAll(async () => {
    // Setup test environment
    process.env.BOT_TOKEN = 'test_token';
    process.env.DB_PATH = ':memory:'; // Use in-memory SQLite for tests
  });

  afterAll(async () => {
    if (bot) {
      await bot.stop();
    }
  });

  test('should initialize database', async () => {
    await db.init();
    expect(db.db).toBeDefined();
  });

  test('should create and retrieve user', async () => {
    await db.init();
    
    const telegramId = 123456789;
    const username = 'testuser';
    
    await db.createUser(telegramId, username);
    const user = await db.getUser(telegramId);
    
    expect(user).toBeDefined();
    expect(user.telegram_id).toBe(telegramId);
    expect(user.username).toBe(username);
  });

  test('should add and retrieve keywords', async () => {
    await db.init();
    
    const telegramId = 123456789;
    await db.createUser(telegramId, 'testuser');
    const user = await db.getUser(telegramId);
    
    const keyword = 'test keyword';
    await db.addKeyword(user.id, keyword);
    
    const keywords = await db.getUserKeywords(user.id);
    expect(keywords).toHaveLength(1);
    expect(keywords[0].keyword).toBe(keyword);
  });

  test('should add and retrieve channels', async () => {
    await db.init();
    
    const telegramId = 123456789;
    await db.createUser(telegramId, 'testuser');
    const user = await db.getUser(telegramId);
    
    const channelId = '-100123456789';
    await db.addChannel(user.id, channelId, 'Test Channel');
    
    const channels = await db.getUserChannels(user.id);
    expect(channels).toHaveLength(1);
    expect(channels[0].channel_id).toBe(channelId);
  });
});