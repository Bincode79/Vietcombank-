import { getSyncDb, initDb } from './src/config/database.js';
import crypto from 'crypto';

await initDb();
const db = getSyncDb();

const userId = crypto.randomUUID();
const now = new Date().toISOString();
const stmt = await db.prepare(`
  INSERT INTO users (id, username, email, phone, password_hash, full_name, date_of_birth, cccd, address, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
await stmt.run(userId, 'testdebug', 'test@debug.com', '0901234567', 'hash', 'Test User', '1990-01-01', '001200001234', 'Address', now, now);

const result = (await db.prepare('SELECT * FROM users')).all();
console.log('All users:', result);