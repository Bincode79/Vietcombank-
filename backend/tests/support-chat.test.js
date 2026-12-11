/**
 * Integration tests for two-way support chat (guest <-> admin).
 * Runs the real notifications router against a scratch SQLite DB.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import express from 'express';
import { open } from 'sqlite';
import sqlite3 from 'sqlite3';

process.env.DB_PATH = './database/test_support_chat.db';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-support';

const { getDb, closeDb, initDb } = await import('../src/config/database.js');
const { generateTokens } = await import('../src/middleware/auth.js');
const { default: notificationRoutes } = await import('../src/routes/notifications.js');

const app = express();
app.use(express.json());
app.use('/api/notifications', notificationRoutes);

let server;
let base;
let db;
let adminId, custId;

function tokenFor(id, username, role) {
  return generateTokens({ id, username, role, full_name: username }).accessToken;
}

async function call(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let parsed = null;
  try { parsed = JSON.parse(text); } catch { parsed = text; }
  return { status: res.status, body: parsed };
}

beforeAll(async () => {
  await initDb();
  db = await getDb();
  adminId = 'admin-chat-1';
  custId = 'cust-chat-1';
  await db.run(`INSERT OR IGNORE INTO users (id, username, email, phone, password_hash, full_name, role, status)
    VALUES (?, 'Admin', 'admin-chat@test.local', '0900000001', 'x', 'Admin', 'admin', 'active')`, [adminId]);
  await db.run(`INSERT OR IGNORE INTO users (id, username, email, phone, password_hash, full_name, role, status)
    VALUES (?, 'khachchat', 'khach-chat@test.local', '0900000002', 'x', 'Khach Chat', 'customer', 'active')`, [custId]);
  server = app.listen(0);
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  if (server) await new Promise(r => server.close(r));
  await closeDb();
});

beforeEach(async () => {
  await db.run(`DELETE FROM support_messages`);
  await db.run(`DELETE FROM support_guest_info`);
  await db.run(`DELETE FROM support_replies`);
  await db.run(`DELETE FROM notifications WHERE reference_type = 'support'`);
});

async function createThread() {
  const r = await call('POST', '/api/notifications/support', {
    body: { topic: 'support', message: 'Tôi cần hỗ trợ về thẻ', name: 'Nguyen Van A', phone: '0912345678' }
  });
  expect(r.status).toBe(201);
  return r.body.token;
}

describe('Two-way support chat', () => {
  it('khách tạo phiên và gửi thêm tin nhắn, trạng thái trả đủ luồng', async () => {
    const token = await createThread();
    const sent = await call('POST', '/api/notifications/support/message', { body: { token, message: 'Số điện thoại của tôi là 0912...' } });
    expect(sent.status).toBe(200);
    const status = await call('POST', '/api/notifications/support/status', { body: { token } });
    expect(status.status).toBe(200);
    expect(status.body.messages).toHaveLength(2);
    expect(status.body.messages[0].sender).toBe('guest');
    expect(status.body.messages[0].message).toContain('hỗ trợ về thẻ');
  });

  it('admin đọc luồng, gửi tin tự do và khách thấy ngay trong status', async () => {
    const token = await createThread();
    const adminTok = tokenFor(adminId, 'Admin', 'admin');
    const inbox = await call('GET', '/api/notifications/support', { token: adminTok });
    expect(inbox.status).toBe(200);
    const item = inbox.body.items.find(i => i.guest_name === 'Nguyen Van A');
    expect(item).toBeTruthy();
    expect(item.guest_phone).toBe('0912345678');
    const thread = await call('GET', `/api/notifications/support/thread/${item.reference_id}`, { token: adminTok });
    expect(thread.status).toBe(200);
    expect(thread.body.messages.length).toBeGreaterThanOrEqual(1);
    expect(thread.body.guest.name).toBe('Nguyen Van A');
    const sent = await call('POST', '/api/notifications/support/admin-message', {
      token: adminTok, body: { requestId: item.reference_id, message: 'Chào bạn, tôi hỗ trợ ngay đây.' }
    });
    expect(sent.status).toBe(200);
    const status = await call('POST', '/api/notifications/support/status', { body: { token } });
    const last = status.body.messages[status.body.messages.length - 1];
    expect(last.sender).toBe('admin');
    expect(last.message).toContain('hỗ trợ ngay');
  });

  it('khách hàng thường bị chặn xem hộp thư và gửi tin admin', async () => {
    const token = await createThread();
    const adminTok = tokenFor(adminId, 'Admin', 'admin');
    const inbox = await call('GET', '/api/notifications/support', { token: adminTok });
    const item = inbox.body.items[0];
    const custTok = tokenFor(custId, 'khachchat', 'customer');
    const deniedInbox = await call('GET', '/api/notifications/support', { token: custTok });
    expect(deniedInbox.status).toBe(403);
    const deniedSend = await call('POST', '/api/notifications/support/admin-message', {
      token: custTok, body: { requestId: item.reference_id, message: 'hack' }
    });
    expect(deniedSend.status).toBe(403);
    const deniedThread = await call('GET', `/api/notifications/support/thread/${item.reference_id}`, { token: custTok });
    expect(deniedThread.status).toBe(403);
  });

  it('token sai hoặc tin nhắn trống bị từ chối', async () => {
    const badToken = 'a'.repeat(64);
    const r1 = await call('POST', '/api/notifications/support/message', { body: { token: badToken, message: 'hello' } });
    expect(r1.status).toBe(404);
    const token = await createThread();
    const r2 = await call('POST', '/api/notifications/support/message', { body: { token, message: '   ' } });
    expect(r2.status).toBe(400);
  });

  it('phản hồi mẫu cũ vẫn hoạt động và vào luồng chat', async () => {
    const token = await createThread();
    const adminTok = tokenFor(adminId, 'Admin', 'admin');
    const inbox = await call('GET', '/api/notifications/support', { token: adminTok });
    const item = inbox.body.items[0];
    const answer = inbox.body.answers[0];
    const r = await call('POST', '/api/notifications/support/reply', { token: adminTok, body: { requestId: item.reference_id, answer } });
    expect(r.status).toBe(200);
    const status = await call('POST', '/api/notifications/support/status', { body: { token } });
    expect(status.body.reply).toBe(answer);
    expect(status.body.messages.some(m => m.sender === 'admin' && m.message === answer)).toBe(true);
  });
});
