const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'photo-upgrader.db');

class Database {
  constructor() {
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err);
      } else {
        console.log('Connected to SQLite database');
        this.init();
      }
    });
  }

  init() {
    // Create tables if they don't exist
    this.db.serialize(() => {
      // Usage tracking table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS usage (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          original_filename TEXT,
          enhanced_filename TEXT,
          file_size INTEGER,
          processing_time_ms INTEGER,
          enhancement_type TEXT DEFAULT 'real-estate',
          user_ip TEXT
        )
      `);

      // Simple analytics table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS daily_stats (
          date DATE PRIMARY KEY,
          total_uploads INTEGER DEFAULT 0,
          total_processing_time_ms INTEGER DEFAULT 0,
          unique_ips INTEGER DEFAULT 0
        )
      `);
    });
  }

  // Log photo enhancement
  logEnhancement(originalFilename, enhancedFilename, fileSize, processingTime, userIp) {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        INSERT INTO usage (original_filename, enhanced_filename, file_size, processing_time_ms, user_ip)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      stmt.run([originalFilename, enhancedFilename, fileSize, processingTime, userIp], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.lastID);
        }
      });
      
      stmt.finalize();
    });
  }

  // Get usage stats
  getStats(days = 7) {
    return new Promise((resolve, reject) => {
      this.db.all(`
        SELECT 
          DATE(timestamp) as date,
          COUNT(*) as uploads,
          AVG(processing_time_ms) as avg_processing_time,
          COUNT(DISTINCT user_ip) as unique_users,
          SUM(file_size) as total_bytes
        FROM usage 
        WHERE timestamp >= datetime('now', '-${days} days')
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
      `, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // Get total usage count
  getTotalUploads() {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT COUNT(*) as total FROM usage', (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row.total);
        }
      });
    });
  }

  close() {
    this.db.close((err) => {
      if (err) {
        console.error('Error closing database:', err);
      } else {
        console.log('Database connection closed');
      }
    });
  }
}

module.exports = Database;