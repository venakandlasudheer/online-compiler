// Run once: creates the tables.
import { db } from './lib/db.js';

await db.query(`CREATE TABLE IF NOT EXISTS compiler_runs (
  id INT AUTO_INCREMENT PRIMARY KEY, ip VARCHAR(45) NOT NULL, at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, KEY idx_ip_at (ip, at))`);
await db.query(`CREATE TABLE IF NOT EXISTS compiler_snippets (
  id CHAR(10) PRIMARY KEY, language VARCHAR(10) NOT NULL, code MEDIUMTEXT NOT NULL, stdin TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
console.log('Database is ready');
await db.end();
