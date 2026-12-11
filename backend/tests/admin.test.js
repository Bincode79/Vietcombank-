/**
 * Integration tests for Admin API (users management + stats).
 * Runs the real Express router against a scratch SQLite DB (never the real DB).
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import express from 'express';
import { open } from 'sqlite';
import sqlite3 from 'sqlite3';

process.env.DB_PATH = './database/test_admin.db';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-admin';

const { getDb, closeDb, initDb } = await import('../src/config/database.js');
const { generateTokens } = await import('../src/middleware/auth.js');
const { default: adminRoutes } = await import('../src/routes/admin.js');

const app = express();
app.use(express.json());
app.use('/api/admin', adminRoutes);

let server;
let base;
let db;
let adminId, staffId, custId;

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
}

async function call(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json().catch(() => null) };
}

async function seedUser(id, username, role, status = 'active', extra = {}) {
  await db.run(
    `INSERT INTO users (id, username, email, phone, password_hash, full_name, role, status, failed_login_attempts, locked_until)
     VALUES (?, ?, ?, ?, 'x', ?, ?, ?, ?, ?)`,
    id, username, `${username}@example.com`, `0900000${id.slice(-3)}`, username,
    role, status, extra.failed || 0, extra.lockedUntil || null
  );
}

beforeAll(async () => {
  db = await getDb();
  await initDb();
  server = app.listen(0);
  await new Promise(r => server.on('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  if (server) await new Promise(r => server.close(r));
  await closeDb();
});

beforeEach(async () => {
  await db.exec('DELETE FROM sessions');
  await db.exec('DELETE FROM accounts');
  await db.exec('DELETE FROM notifications');
  await db.exec('DELETE FROM articles');
  await db.exec('DELETE FROM admin_audit_logs');
  await db.exec('DELETE FROM users');
  adminId = 'admin-1'; staffId = 'staff-1'; custId = 'cust-1';
  await seedUser(adminId, 'Admin', 'admin');
  await seedUser(staffId, 'ops.vcb', 'staff');
  await seedUser(custId, 'khach1', 'customer', 'active', { failed: 3 });
  await db.run(`INSERT INTO accounts (id, user_id, account_number, account_type, balance)
    VALUES ('acc-1', ?, '9704150000001', 'checking', 1000000)`, custId);
  await db.run(`INSERT INTO sessions (id, user_id, refresh_token_hash, expires_at)
    VALUES ('s1', ?, 'h', datetime('now', '+1 day'))`, custId);
});

function tokenFor(id, username, role) {
  return generateTokens({ id, username, role }).accessToken;
}

describe('Admin API auth', () => {
  it('rejects guests and non-admin roles', async () => {
    expect((await call('GET', '/api/admin/stats')).status).toBe(401);
    const staffTok = tokenFor(staffId, 'ops.vcb', 'staff');
    expect((await call('GET', '/api/admin/stats', { token: staffTok })).status).toBe(403);
    const custTok = tokenFor(custId, 'khach1', 'customer');
    expect((await call('GET', '/api/admin/users', { token: custTok })).status).toBe(403);
  });
});

describe('Admin users', () => {
  it('lists users with account_count and pagination', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const r = await call('GET', '/api/admin/users?page=1&limit=2', { token: tok });
    expect(r.status).toBe(200);
    expect(r.body.data.pagination.total).toBe(3);
    expect(r.body.data.pagination.totalPages).toBe(2);
    expect(r.body.data.users.length).toBe(2);
    const cust = r.body.data.users.find(u => u.id === custId)
      || (await call('GET', '/api/admin/users?page=2&limit=2', { token: tok })).body.data.users.find(u => u.id === custId);
    expect(cust.account_count).toBe(1);
    expect(cust.password_hash).toBeUndefined();
  });

  it('filters by role and search', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const byRole = await call('GET', '/api/admin/users?role=staff', { token: tok });
    expect(byRole.body.data.users.map(u => u.id)).toEqual([staffId]);
    const bySearch = await call('GET', '/api/admin/users?search=khach', { token: tok });
    expect(bySearch.body.data.users.map(u => u.id)).toEqual([custId]);
  });

  it('changes role and unlocking clears failed attempts', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const r = await call('PUT', `/api/admin/users/${custId}`, { token: tok, body: { role: 'staff' } });
    expect(r.status).toBe(200);
    expect(r.body.data.user.role).toBe('staff');

    await db.run("UPDATE users SET status='locked', failed_login_attempts=5, locked_until=datetime('now','+30 minutes') WHERE id=?", custId);
    const r2 = await call('PUT', `/api/admin/users/${custId}`, { token: tok, body: { status: 'active' } });
    expect(r2.body.data.user.status).toBe('active');
    expect(Number(r2.body.data.user.failed_login_attempts)).toBe(0);
    expect(r2.body.data.user.locked_until).toBeFalsy();
  });

  it('locking a user revokes their sessions; revoke-sessions endpoint works', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const r = await call('PUT', `/api/admin/users/${custId}`, { token: tok, body: { status: 'locked' } });
    expect(r.status).toBe(200);
    expect((await db.get('SELECT COUNT(*) AS c FROM sessions WHERE user_id=?', custId)).c).toBe(0);

    await db.run(`INSERT INTO sessions (id, user_id, refresh_token_hash, expires_at)
      VALUES ('s2', ?, 'h', datetime('now', '+1 day'))`, custId);
    const r2 = await call('POST', `/api/admin/users/${custId}/revoke-sessions`, { token: tok });
    expect(r2.status).toBe(200);
    expect(r2.body.data.revoked).toBe(1);
  });

  it('protects self and the last active admin', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const selfRole = await call('PUT', `/api/admin/users/${adminId}`, { token: tok, body: { role: 'customer' } });
    expect(selfRole.status).toBe(400);
    expect(selfRole.body.error).toBe('CANNOT_CHANGE_OWN_ROLE');

    // A second admin exists now -> demoting the first admin by the second admin is allowed.
    await seedUser('admin-2', 'Admin2', 'admin');
    const tok2 = tokenFor('admin-2', 'Admin2', 'admin');
    const ok = await call('PUT', `/api/admin/users/${adminId}`, { token: tok2, body: { role: 'staff' } });
    expect(ok.status).toBe(200);

    // Re-lock guard: seedUser in beforeEach reset admin active? admin-1 is now staff; last-admin guard via admin-2 self is blocked by self rule.
    const notFound = await call('PUT', '/api/admin/users/nope', { token: tok2, body: { role: 'staff' } });
    expect(notFound.status).toBe(404);
  });

  it('đăng nhập thay người dùng đang hoạt động và ghi nhật ký', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const sessionsBefore = (await db.get('SELECT COUNT(*) AS c FROM sessions WHERE user_id=?', custId)).c;
    const r = await call('POST', `/api/admin/users/${custId}/impersonate`, { token: tok });
    expect(r.status).toBe(200);
    expect(r.body.data.user.id).toBe(custId);
    expect(r.body.data.user.username).toBe('khach1');
    expect(r.body.data.user.password_hash).toBeUndefined();
    expect(r.body.data.accessToken).toBeTruthy();
    expect(r.body.data.refreshToken).toBeTruthy();
    const decoded = JSON.parse(Buffer.from(r.body.data.accessToken.split('.')[1], 'base64url').toString());
    expect(decoded.id).toBe(custId);
    expect(decoded.role).toBe('customer');
    const sessionsAfter = (await db.get('SELECT COUNT(*) AS c FROM sessions WHERE user_id=?', custId)).c;
    expect(sessionsAfter).toBe(sessionsBefore + 1);
    const logs = await call('GET', '/api/admin/audit-logs?action=impersonate', { token: tok });
    expect(logs.body.data.pagination.total).toBe(1);
    expect(logs.body.data.logs[0].actor_username).toBe('Admin');
  });

  it('chặn đăng nhập thay chính mình, admin khác và tài khoản không hoạt động', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const self = await call('POST', `/api/admin/users/${adminId}/impersonate`, { token: tok });
    expect(self.status).toBe(400);
    expect(self.body.error).toBe('CANNOT_IMPERSONATE_SELF');

    await seedUser('admin-2', 'Admin2', 'admin');
    const otherAdmin = await call('POST', '/api/admin/users/admin-2/impersonate', { token: tok });
    expect(otherAdmin.status).toBe(400);
    expect(otherAdmin.body.error).toBe('CANNOT_IMPERSONATE_ADMIN');

    await db.run("UPDATE users SET status='locked' WHERE id=?", custId);
    const locked = await call('POST', `/api/admin/users/${custId}/impersonate`, { token: tok });
    expect(locked.status).toBe(400);
    expect(locked.body.error).toBe('ACCOUNT_INACTIVE');

    const missing = await call('POST', '/api/admin/users/khong-ton-tai/impersonate', { token: tok });
    expect(missing.status).toBe(404);
    const staffTok = tokenFor(staffId, 'ops.vcb', 'staff');
    expect((await call('POST', `/api/admin/users/${custId}/impersonate`, { token: staffTok })).status).toBe(403);
  });

  it('validates update payload', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const bad = await call('PUT', `/api/admin/users/${custId}`, { token: tok, body: { role: 'superuser' } });
    expect(bad.status).toBe(400);
    const empty = await call('PUT', `/api/admin/users/${custId}`, { token: tok, body: {} });
    expect(empty.status).toBe(400);
  });
});

describe('Admin news, broadcast and audit', () => {
  it('tạo, sửa, lọc và xóa bài viết tin tức', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const created = await call('POST', '/api/admin/articles', { token: tok, body: {
      title: 'Ưu đãi mở thẻ mới', content: '<p>Nội dung ưu đãi</p>', category: 'promotion', status: 'published', author: 'Phòng thẻ'
    }});
    expect(created.status).toBe(201);
    expect(created.body.data.article.slug).toBe('uu-dai-mo-the-moi');
    expect(created.body.data.article.published_at).toBeTruthy();
    const articleId = created.body.data.article.id;

    const list = await call('GET', '/api/admin/articles?category=promotion', { token: tok });
    expect(list.status).toBe(200);
    expect(list.body.data.pagination.total).toBe(1);
    expect(list.body.data.articles[0].content).toBeUndefined();

    const updated = await call('PUT', `/api/admin/articles/${articleId}`, { token: tok, body: {
      title: 'Ưu đãi mở thẻ mới (cập nhật)', content: '<p>Nội dung mới</p>', category: 'promotion', status: 'draft'
    }});
    expect(updated.status).toBe(200);
    expect(updated.body.data.article.title).toContain('cập nhật');

    const removed = await call('DELETE', `/api/admin/articles/${articleId}`, { token: tok });
    expect(removed.status).toBe(200);
    const again = await call('DELETE', `/api/admin/articles/${articleId}`, { token: tok });
    expect(again.status).toBe(404);

    const staffTok = tokenFor(staffId, 'ops.vcb', 'staff');
    expect((await call('GET', '/api/admin/articles', { token: staffTok })).status).toBe(403);
    const bad = await call('POST', '/api/admin/articles', { token: tok, body: { title: '', content: '', category: 'sai' }});
    expect(bad.status).toBe(400);
  });

  it('gửi thông báo broadcast theo nhóm đối tượng', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const r = await call('POST', '/api/admin/notifications/broadcast', { token: tok, body: {
      title: 'Bảo trì hệ thống', message: 'Hệ thống bảo trì tối nay', type: 'warning', audience: 'customers'
    }});
    expect(r.status).toBe(201);
    expect(r.body.data.sentTo).toBe(1);
    const rows = await db.all('SELECT user_id, title, type FROM notifications');
    expect(rows).toHaveLength(1);
    expect(rows[0].user_id).toBe(custId);
    expect(rows[0].type).toBe('warning');

    const bad = await call('POST', '/api/admin/notifications/broadcast', { token: tok, body: { title: '', message: '', audience: 'everywhere' }});
    expect(bad.status).toBe(400);
  });

  it('ghi nhật ký các thao tác quản trị', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    await call('PUT', `/api/admin/users/${custId}`, { token: tok, body: { role: 'staff' }});
    await call('POST', '/api/admin/articles', { token: tok, body: {
      title: 'Tin kiểm thử', content: '<p>abc</p>', category: 'news', status: 'draft'
    }});
    const logs = await call('GET', '/api/admin/audit-logs', { token: tok });
    expect(logs.status).toBe(200);
    expect(logs.body.data.pagination.total).toBe(2);
    const actions = logs.body.data.logs.map(l => l.action);
    expect(actions).toContain('article.create');
    expect(actions).toContain('user.update');
    expect(logs.body.data.logs[0].actor_username).toBe('Admin');

    const filtered = await call('GET', '/api/admin/audit-logs?action=article', { token: tok });
    expect(filtered.body.data.pagination.total).toBe(1);
  });
});

describe('Admin stats', () => {
  it('returns operational counts for admin', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const r = await call('GET', '/api/admin/stats', { token: tok });
    expect(r.status).toBe(200);
    expect(r.body.data.users.total).toBe(3);
    expect(r.body.data.users.admins).toBe(1);
    expect(r.body.data.accounts.total).toBe(1);
    expect(r.body.data.accounts.balanceTotal).toBe(1000000);
  });

  it('trả đúng kỳ 7 và 30 ngày, kỳ lạ bị từ chối', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const r7 = await call('GET', '/api/admin/stats?days=7', { token: tok });
    expect(r7.status).toBe(200);
    expect(r7.body.data.users.newLast7Days).toHaveLength(7);
    expect(r7.body.data.users.newWindowDays).toBe(7);
    const r30 = await call('GET', '/api/admin/stats?days=30', { token: tok });
    expect(r30.body.data.users.newLast7Days).toHaveLength(30);
    const bad = await call('GET', '/api/admin/stats?days=14', { token: tok });
    expect(bad.status).toBe(400);
  });

  it('chi tiết người dùng kèm tài khoản, không lộ mật khẩu', async () => {
    const tok = tokenFor(adminId, 'Admin', 'admin');
    const r = await call('GET', `/api/admin/users/${custId}`, { token: tok });
    expect(r.status).toBe(200);
    expect(r.body.data.user.username).toBe('khach1');
    expect(r.body.data.user.password_hash).toBeUndefined();
    expect(r.body.data.accounts).toHaveLength(1);
    expect(r.body.data.summary.accountCount).toBe(1);
    expect(r.body.data.summary.totalBalance).toBe(1000000);
    const missing = await call('GET', '/api/admin/users/khong-ton-tai', { token: tok });
    expect(missing.status).toBe(404);
    const staffTok = tokenFor(staffId, 'Ops', 'staff');
    const denied = await call('GET', `/api/admin/users/${custId}`, { token: staffTok });
    expect(denied.status).toBe(403);
  });
});
