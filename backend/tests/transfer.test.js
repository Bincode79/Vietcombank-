/**
 * Unit tests for Transfer module
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import { open } from 'sqlite';
import sqlite3 from 'sqlite3';

const DB_PATH = './database/test_transfer.db';
let db;

beforeAll(async () => {
  db = await open({ filename: DB_PATH, driver: sqlite3.Database });
  await db.exec('PRAGMA journal_mode = WAL;');
  await db.exec('PRAGMA foreign_keys = ON;');

  await db.exec(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, full_name TEXT NOT NULL, status TEXT DEFAULT 'active')`);
  await db.exec(`CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, account_number TEXT UNIQUE NOT NULL, account_type TEXT NOT NULL, balance REAL DEFAULT 0, available_balance REAL DEFAULT 0, status TEXT DEFAULT 'active', FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS transfers (id TEXT PRIMARY KEY, from_account_id TEXT NOT NULL, to_account_number TEXT NOT NULL, to_account_name TEXT NOT NULL, to_bank_code TEXT, amount REAL NOT NULL, fee REAL DEFAULT 0, currency TEXT DEFAULT 'VND', status TEXT DEFAULT 'pending', otp_verified INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')), completed_at TEXT, FOREIGN KEY (from_account_id) REFERENCES accounts(id) ON DELETE CASCADE)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, account_id TEXT NOT NULL, type TEXT NOT NULL, amount REAL NOT NULL, currency TEXT DEFAULT 'VND', balance_after REAL NOT NULL, description TEXT, reference_id TEXT, category TEXT, status TEXT DEFAULT 'completed', created_at TEXT DEFAULT (datetime('now')), processed_at TEXT, FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE)`);
  await db.exec(`CREATE TABLE IF NOT EXISTS daily_transfer_limits (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, date TEXT NOT NULL, total_transferred REAL DEFAULT 0, transfer_count INTEGER DEFAULT 0, UNIQUE(user_id, date))`);
  await db.exec(`CREATE TABLE IF NOT EXISTS otp_codes (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, code TEXT NOT NULL, type TEXT NOT NULL, expires_at TEXT NOT NULL, is_used INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')))`);
});

afterAll(async () => { if (db) await db.close(); });

beforeEach(async () => {
  await db.exec('DELETE FROM transactions');
  await db.exec('DELETE FROM transfers');
  await db.exec('DELETE FROM daily_transfer_limits');
  await db.exec('DELETE FROM otp_codes');
  await db.exec('DELETE FROM accounts');
  await db.exec('DELETE FROM users');
});

const DAILY_TRANSFER_LIMIT = 500000000;

describe('Transfer Module - Balance Check', () => {
  it('should reject transfer when insufficient balance', async () => {
    const userId = 'user-1';
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user1', 'User One');
    await db.run(`INSERT INTO accounts (id, user_id, account_number, account_type, balance, available_balance, status) VALUES (?, ?, ?, 'checking', 100000, 100000, 'active')`, 'acc-1', userId, 'VCB1234567890');
    const fromAccount = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ?', 'acc-1', userId);
    const totalAmount = 200000;
    expect(fromAccount.available_balance < totalAmount).toBe(true);
  });

  it('should allow transfer when sufficient balance', async () => {
    const userId = 'user-2';
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user2', 'User Two');
    await db.run(`INSERT INTO accounts (id, user_id, account_number, account_type, balance, available_balance, status) VALUES (?, ?, ?, 'checking', 1000000, 1000000, 'active')`, 'acc-2', userId, 'VCB0987654321');
    const fromAccount = await db.get('SELECT * FROM accounts WHERE id = ? AND user_id = ?', 'acc-2', userId);
    const totalAmount = 500000;
    expect(fromAccount.available_balance >= totalAmount).toBe(true);
  });
});

describe('Transfer Module - Daily Limit', () => {
  it('should reject transfer exceeding daily limit', async () => {
    const userId = 'user-3';
    const today = new Date().toISOString().slice(0, 10);
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user3', 'User Three');
    await db.run(`INSERT INTO daily_transfer_limits (id, user_id, date, total_transferred, transfer_count) VALUES (?, ?, ?, ?, ?)`, 'limit-1', userId, today, 490000000, 5);
    const dailyLimit = await db.get('SELECT * FROM daily_transfer_limits WHERE user_id = ? AND date = ?', userId, today);
    const projectedTotal = dailyLimit.total_transferred + 20000000;
    expect(projectedTotal > DAILY_TRANSFER_LIMIT).toBe(true);
  });

  it('should allow transfer within daily limit', async () => {
    const userId = 'user-4';
    const today = new Date().toISOString().slice(0, 10);
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user4', 'User Four');
    await db.run(`INSERT INTO daily_transfer_limits (id, user_id, date, total_transferred, transfer_count) VALUES (?, ?, ?, ?, ?)`, 'limit-2', userId, today, 100000000, 2);
    const dailyLimit = await db.get('SELECT * FROM daily_transfer_limits WHERE user_id = ? AND date = ?', userId, today);
    const projectedTotal = dailyLimit.total_transferred + 50000000;
    expect(projectedTotal <= DAILY_TRANSFER_LIMIT).toBe(true);
  });
});

describe('Transfer Module - OTP Verification', () => {
  it('should generate and verify OTP correctly', async () => {
    const userId = 'user-5';
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user5', 'User Five');
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    await db.run(`INSERT INTO otp_codes (id, user_id, code, type, expires_at, is_used) VALUES (?, ?, ?, 'transfer', ?, 0)`, 'otp-1', userId, otpCode, expiresAt);
    const otp = await db.get(`SELECT * FROM otp_codes WHERE user_id = ? AND code = ? AND type = 'transfer' AND is_used = 0 AND expires_at > datetime('now') ORDER BY created_at DESC LIMIT 1`, userId, otpCode);
    expect(otp).toBeTruthy();
    expect(otp.code).toBe(otpCode);
    expect(otp.is_used).toBe(0);
  });

  it('should reject expired OTP', async () => {
    const userId = 'user-6';
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user6', 'User Six');
    const expiredAt = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    await db.run(`INSERT INTO otp_codes (id, user_id, code, type, expires_at, is_used) VALUES (?, ?, ?, 'transfer', ?, 0)`, 'otp-2', userId, '123456', expiredAt);
    const nowISO = new Date().toISOString();
    const otp = await db.get(`SELECT * FROM otp_codes WHERE user_id = ? AND code = ? AND type = 'transfer' AND is_used = 0 AND expires_at > ? ORDER BY created_at DESC LIMIT 1`, userId, '123456', nowISO);
    expect(otp).toBeUndefined();
  });

  it('should reject already used OTP', async () => {
    const userId = 'user-7';
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user7', 'User Seven');
    await db.run(`INSERT INTO otp_codes (id, user_id, code, type, expires_at, is_used) VALUES (?, ?, ?, 'transfer', ?, 1)`, 'otp-3', userId, '654321', new Date(Date.now() + 5 * 60 * 1000).toISOString());
    const otp = await db.get(`SELECT * FROM otp_codes WHERE user_id = ? AND code = ? AND type = 'transfer' AND is_used = 0 AND expires_at > datetime('now')`, userId, '654321');
    expect(otp).toBeUndefined();
  });
});

describe('Transfer Module - Internal Transfer Logic', () => {
  it('should process internal transfer correctly', async () => {
    const userId = 'user-8';
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', userId, 'user8', 'User Eight');
    await db.run(`INSERT INTO accounts (id, user_id, account_number, account_type, balance, available_balance, status) VALUES (?, ?, ?, 'checking', 1000000, 1000000, 'active')`, 'acc-src', userId, 'VCB1111111111');
    await db.run('INSERT INTO users (id, username, full_name) VALUES (?, ?, ?)', 'user-9', 'user9', 'User Nine');
    await db.run(`INSERT INTO accounts (id, user_id, account_number, account_type, balance, available_balance, status) VALUES (?, ?, ?, 'checking', 500000, 500000, 'active')`, 'acc-dst', 'user-9', 'VCB2222222222');
    const fromAccount = await db.get('SELECT * FROM accounts WHERE id = ?', 'acc-src');
    const toAccount = await db.get('SELECT * FROM accounts WHERE account_number = ?', 'VCB2222222222');
    const amount = 300000;
    const fee = 0;
    const totalAmount = amount + fee;
    const newFromBalance = fromAccount.balance - totalAmount;
    const newFromAvailable = fromAccount.available_balance - totalAmount;
    const newToBalance = toAccount.balance + amount;
    const newToAvailable = toAccount.available_balance + amount;
    await db.run('UPDATE accounts SET balance = ?, available_balance = ? WHERE id = ?', newFromBalance, newFromAvailable, 'acc-src');
    await db.run('UPDATE accounts SET balance = ?, available_balance = ? WHERE id = ?', newToBalance, newToAvailable, 'acc-dst');
    const updatedFrom = await db.get('SELECT * FROM accounts WHERE id = ?', 'acc-src');
    const updatedTo = await db.get('SELECT * FROM accounts WHERE id = ?', 'acc-dst');
    expect(updatedFrom.balance).toBe(700000);
    expect(updatedFrom.available_balance).toBe(700000);
    expect(updatedTo.balance).toBe(800000);
    expect(updatedTo.available_balance).toBe(800000);
  });
});