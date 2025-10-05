const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');
const config = require('../config/config');

class Database {
  constructor() {
    this.db = null;
  }

  async init() {
    // Ensure data directory exists
    const dataDir = path.dirname(config.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(config.dbPath, (err) => {
        if (err) {
          logger.error('Error opening database:', err);
          reject(err);
        } else {
          logger.info('Connected to SQLite database');
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async createTables() {
    const tables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        telegram_id INTEGER UNIQUE NOT NULL,
        username TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT 1
      )`,
      `CREATE TABLE IF NOT EXISTS channels (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        channel_id TEXT NOT NULL,
        channel_name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(user_id, channel_id)
      )`,
      `CREATE TABLE IF NOT EXISTS keywords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        keyword TEXT NOT NULL,
        case_sensitive BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(user_id, keyword)
      )`,
      `CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        channel_id TEXT,
        message_id INTEGER,
        message_text TEXT,
        keyword_matched TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`
    ];

    for (const sql of tables) {
      await this.run(sql);
    }
    
    logger.info('Database tables initialized');
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          logger.error('Database run error:', err);
          reject(err);
        } else {
          resolve({ lastID: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          logger.error('Database get error:', err);
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          logger.error('Database all error:', err);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // User operations
  async createUser(telegramId, username = null) {
    const sql = 'INSERT OR IGNORE INTO users (telegram_id, username) VALUES (?, ?)';
    return await this.run(sql, [telegramId, username]);
  }

  async getUser(telegramId) {
    const sql = 'SELECT * FROM users WHERE telegram_id = ?';
    return await this.get(sql, [telegramId]);
  }

  // Channel operations
  async addChannel(userId, channelId, channelName = null) {
    const sql = 'INSERT OR IGNORE INTO channels (user_id, channel_id, channel_name) VALUES (?, ?, ?)';
    return await this.run(sql, [userId, channelId, channelName]);
  }

  async removeChannel(userId, channelId) {
    const sql = 'DELETE FROM channels WHERE user_id = ? AND channel_id = ?';
    return await this.run(sql, [userId, channelId]);
  }

  async getUserChannels(userId) {
    const sql = 'SELECT * FROM channels WHERE user_id = ?';
    return await this.all(sql, [userId]);
  }

  async getAllChannels() {
    const sql = 'SELECT DISTINCT channel_id FROM channels';
    return await this.all(sql);
  }

  // Keyword operations
  async addKeyword(userId, keyword, caseSensitive = false) {
    const sql = 'INSERT OR IGNORE INTO keywords (user_id, keyword, case_sensitive) VALUES (?, ?, ?)';
    return await this.run(sql, [userId, keyword, caseSensitive]);
  }

  async removeKeyword(userId, keyword) {
    const sql = 'DELETE FROM keywords WHERE user_id = ? AND keyword = ?';
    return await this.run(sql, [userId, keyword]);
  }

  async getUserKeywords(userId) {
    const sql = 'SELECT * FROM keywords WHERE user_id = ?';
    return await this.all(sql, [userId]);
  }

  // Notification operations
  async addNotification(userId, channelId, messageId, messageText, keywordMatched) {
    const sql = `INSERT INTO notifications 
                 (user_id, channel_id, message_id, message_text, keyword_matched) 
                 VALUES (?, ?, ?, ?, ?)`;
    return await this.run(sql, [userId, channelId, messageId, messageText, keywordMatched]);
  }

  async getRecentNotifications(userId, limit = 10) {
    const sql = `SELECT * FROM notifications 
                 WHERE user_id = ? 
                 ORDER BY created_at DESC 
                 LIMIT ?`;
    return await this.all(sql, [userId, limit]);
  }

  close() {
    if (this.db) {
      this.db.close((err) => {
        if (err) {
          logger.error('Error closing database:', err);
        } else {
          logger.info('Database connection closed');
        }
      });
    }
  }
}

module.exports = new Database();