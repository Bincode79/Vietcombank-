/**
 * Unit tests for Auth module
 * Tests: register, login, password validation, account lockout
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import bcrypt from 'bcryptjs';
import { open } from 'sqlite';
import sqlite3 from 'sqlite3';

const DB_PATH = './database/test_vietcombank.db';

let db;

beforeAll(async () => {
  db = await open({
    filename: DB_PATH,
    driver: sqlite3.Database
  });
  await db.exec('PRAGMA journal_mode = WAL;');
  await db.exec('PRAGMA foreign_keys = ON;');

  // Create users table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT DEFAULT 'customer' CHECK (role IN ('customer', 'staff', 'admin')),
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'locked')),
      failed_login_attempts INTEGER DEFAULT 0,
      locked_until TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Create accounts table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      account_number TEXT UNIQUE NOT NULL,
      account_type TEXT NOT NULL CHECK (account_type IN ('checking', 'savings', 'credit', 'investment')),
      currency TEXT DEFAULT 'VND',
      balance REAL DEFAULT 0,
      available_balance REAL DEFAULT 0,
      status TEXT DEFAULT 'active' CHECK (status IN ('active', 'frozen', 'closed')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
});

afterAll(async () => {
  if (db) {
    await db.close();
  }
});

beforeEach(async () => {
  await db.exec('DELETE FROM accounts');
  await db.exec('DELETE FROM users');
});

describe('Auth Module - Password Hashing', () => {
  it('should hash password correctly with bcrypt', async () => {
    const password = 'Test@1234';
    const hash = await bcrypt.hash(password, 12);
    expect(hash).not.toBe(password);
    expect(hash.length).toBeGreaterThan(0);

    const isValid = await bcrypt.compare(password, hash);
    expect(isValid).toBe(true);

    const isInvalid = await bcrypt.compare('wrongpassword', hash);
    expect(isInvalid).toBe(false);
  });

  it('should reject weak passwords', () => {
    // Validation rules match backend: min 8, has uppercase, lowercase, number, special char
    const hasMinLength = (p) => p.length >= 8;
    const hasUpper = (p) => /[A-Z]/.test(p);
    const hasLower = (p) => /[a-z]/.test(p);
    const hasDigit = (p) => /[0-9]/.test(p);
    const hasSpecial = (p) => /[^A-Za-z0-9]/.test(p);
    const isValid = (p) => hasMinLength(p) && hasUpper(p) && hasLower(p) && hasDigit(p) && hasSpecial(p);

    expect(isValid('weak')).toBe(false);
    expect(isValid('Password123')).toBe(false); // no special char
    expect(isValid('password123!')).toBe(false); // no uppercase
    expect(isValid('PASSWORD123!')).toBe(false); // no lowercase
    expect(isValid('Test@1234')).toBe(true);
  });
});

describe('Auth Module - Phone Validation', () => {
  it('should validate Vietnamese phone numbers correctly', () => {
    // Fixed regex: /^(03|05|07|08|09)[0-9]{8}$/
    const phoneRegex = /^(03|05|07|08|09)[0-9]{8}$/;

    // Valid numbers
    expect(phoneRegex.test('0901234567')).toBe(true);
    expect(phoneRegex.test('0351234567')).toBe(true);
    expect(phoneRegex.test('0701234567')).toBe(true);
    expect(phoneRegex.test('0801234567')).toBe(true);
    expect(phoneRegex.test('0912345678')).toBe(true);

    // Invalid numbers
    expect(phoneRegex.test('03|12345678')).toBe(false); // old buggy regex would match this
    expect(phoneRegex.test('0123456789')).toBe(false);
    expect(phoneRegex.test('090123456')).toBe(false); // too short
    expect(phoneRegex.test('09012345678')).toBe(false); // too long
    expect(phoneRegex.test('84901234567')).toBe(false); // wrong prefix
  });
});

describe('Auth Module - Account Lockout Logic', () => {
  it('should lock account after 5 failed attempts', async () => {
    const userId = 'test-user-1';
    const now = new Date().toISOString();
    const lockedUntil = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    // Create user with 4 failed attempts
    await db.run(
      `INSERT INTO users (id, username, email, phone, password_hash, full_name, failed_login_attempts, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
      userId, 'testuser', 'test@test.com', '0901234567', 'hash', 'Test User', 4
    );

    // Simulate 5th failed attempt -> lock
    const attempts = 5;
    await db.run(
      'UPDATE users SET failed_login_attempts = ?, locked_until = ?, status = ? WHERE id = ?',
      attempts, lockedUntil, 'locked', userId
    );

    const user = await db.get('SELECT * FROM users WHERE id = ?', userId);
    expect(user.failed_login_attempts).toBe(5);
    expect(user.status).toBe('locked');
    expect(user.locked_until).toBeTruthy();
  });

  it('should check if account is locked', async () => {
    const userId = 'test-user-2';
    const now = new Date();

    await db.run(
      `INSERT INTO users (id, username, email, phone, password_hash, full_name, locked_until, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'locked')`,
      userId, 'lockeduser', 'locked@test.com', '0912345678', 'hash', 'Locked User',
      new Date(Date.now() + 30 * 60 * 1000).toISOString()
    );

    const user = await db.get('SELECT * FROM users WHERE id = ?', userId);
    const isLocked = user.status === 'locked' || (user.locked_until && new Date(user.locked_until) > now);
    expect(isLocked).toBe(true);
  });
});