import { getDb } from '../config/database.js';
import { generateTokens, storeRefreshToken } from '../middleware/auth.js';
import { randomUUID } from 'crypto';

export async function logAdminAction(req, action, targetType, targetId, detail) {
  try {
    const db = await getDb();
    const actor = req.currentUser || {};
    await db.run(
      `INSERT INTO admin_audit_logs (id, actor_id, actor_username, action, target_type, target_id, detail)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(),
      actor.id || 'unknown',
      actor.username || null,
      action,
      targetType || null,
      targetId ? String(targetId) : null,
      detail ? String(detail).slice(0, 500) : null
    );
  } catch (error) {
    console.error('Admin audit log error:', error);
  }
}

const USER_COUNT = `(SELECT COUNT(*) FROM accounts a WHERE a.user_id = u.id)`;
const USER_COLUMNS = `u.id, u.username, u.email, u.phone, u.full_name, u.role, u.status,
  u.last_login_at, u.failed_login_attempts, u.locked_until, u.created_at, u.updated_at,
  ${USER_COUNT} AS account_count`;

function parsePaging(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
}

function paginationRes(res, page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit)
  };
}

export async function listUsers(req, res) {
  try {
    const db = await getDb();
    const { page, limit, offset } = parsePaging(req.query);
    const where = [];
    const params = [];

    if (req.query.search) {
      const term = `%${String(req.query.search).trim()}%`;
      where.push('(u.username LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR u.full_name LIKE ?)');
      params.push(term, term, term, term);
    }
    if (req.query.role && ['customer', 'staff', 'admin'].includes(req.query.role)) {
      where.push('u.role = ?');
      params.push(req.query.role);
    }
    if (req.query.status && ['active', 'inactive', 'locked'].includes(req.query.status)) {
      where.push('u.status = ?');
      params.push(req.query.status);
    }

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = (await db.get(`SELECT COUNT(*) AS count FROM users u ${clause}`, ...params)).count;
    const users = await db.all(
      `SELECT ${USER_COLUMNS} FROM users u ${clause} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
      ...params, limit, offset
    );

    res.json({ success: true, data: { users, pagination: paginationRes(res, page, limit, total) } });
  } catch (error) {
    console.error('Admin list users error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function updateUser(req, res) {
  try {
    const db = await getDb();
    const { userId } = req.params;
    const { role, status } = req.body || {};
    const target = await db.get('SELECT id, username, role, status FROM users WHERE id = ?', userId);
    if (!target) {
      return res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'Không tìm thấy người dùng' });
    }

    const isSelf = req.currentUser.id === userId;
    if (isSelf && role && role !== target.role) {
      return res.status(400).json({ success: false, error: 'CANNOT_CHANGE_OWN_ROLE', message: 'Không thể tự thay đổi quyền của chính mình' });
    }
    if (isSelf && status && status !== 'active') {
      return res.status(400).json({ success: false, error: 'CANNOT_DEACTIVATE_SELF', message: 'Không thể khóa tài khoản của chính mình' });
    }
    if (target.role === 'admin' && target.status === 'active'
      && ((role && role !== 'admin') || (status && status !== 'active'))) {
      const others = (await db.get(
        "SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND status = 'active' AND id != ?",
        userId
      )).count;
      if (!others) {
        return res.status(400).json({
          success: false,
          error: 'LAST_ADMIN',
          message: 'Không thể hạ quyền hoặc khóa quản trị viên cuối cùng đang còn hoạt động'
        });
      }
    }

    const updates = [];
    const params = [];
    if (role) { updates.push('role = ?'); params.push(role); }
    if (status) {
      updates.push('status = ?'); params.push(status);
      if (status === 'active') {
        updates.push('failed_login_attempts = 0', 'locked_until = NULL');
      }
    }
    if (!updates.length) {
      return res.status(400).json({ success: false, error: 'NO_CHANGES', message: 'Không có thay đổi nào được gửi' });
    }

    params.push(userId);
    await db.run(`UPDATE users SET ${updates.join(', ')}, updated_at = datetime('now') WHERE id = ?`, ...params);
    if (status && status !== 'active') {
      await db.run('DELETE FROM sessions WHERE user_id = ?', userId);
    }
    await logAdminAction(req, 'user.update', 'user', userId, `Đổi quyền: ${role || target.role}; Trạng thái: ${status || target.status}`);

    const user = await db.get(`SELECT ${USER_COLUMNS} FROM users u WHERE u.id = ?`, userId);
    res.json({ success: true, message: 'Đã cập nhật người dùng', data: { user } });
  } catch (error) {
    console.error('Admin update user error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function revokeUserSessions(req, res) {
  try {
    const db = await getDb();
    const { userId } = req.params;
    const target = await db.get('SELECT id FROM users WHERE id = ?', userId);
    if (!target) {
      return res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'Không tìm thấy người dùng' });
    }
    const result = await db.run('DELETE FROM sessions WHERE user_id = ?', userId);
    await logAdminAction(req, 'user.revoke_sessions', 'user', userId, `Thu hồi ${result.changes || 0} phiên đăng nhập`);
    res.json({
      success: true,
      message: 'Đã đăng xuất khỏi tất cả thiết bị',
      data: { revoked: result.changes || 0 }
    });
  } catch (error) {
    console.error('Admin revoke sessions error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function impersonateUser(req, res) {
  try {
    const db = await getDb();
    const { userId } = req.params;
    const actor = req.currentUser;

    if (!actor) {
      return res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Chưa đăng nhập' });
    }
    if (String(actor.id) === String(userId)) {
      return res.status(400).json({ success: false, error: 'CANNOT_IMPERSONATE_SELF', message: 'Bạn đang đăng nhập bằng chính tài khoản này' });
    }

    const target = await db.get(
      'SELECT id, username, email, phone, full_name, role, status FROM users WHERE id = ?',
      userId
    );
    if (!target) {
      return res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'Không tìm thấy người dùng' });
    }
    if (target.role === 'admin') {
      return res.status(400).json({ success: false, error: 'CANNOT_IMPERSONATE_ADMIN', message: 'Không thể đăng nhập thay quản trị viên khác' });
    }
    if (target.status !== 'active') {
      return res.status(400).json({ success: false, error: 'ACCOUNT_INACTIVE', message: 'Tài khoản người dùng đang bị khóa hoặc tạm ngưng' });
    }

    const tokens = generateTokens({ id: target.id, username: target.username, role: target.role });
    await storeRefreshToken(target.id, tokens.refreshToken, req);
    await logAdminAction(req, 'user.impersonate', 'user', target.id, `Đăng nhập thay ${target.username}`);

    res.json({
      success: true,
      message: `Đã đăng nhập thay ${target.full_name || target.username}`,
      data: { user: target, ...tokens }
    });
  } catch (error) {
    console.error('Admin impersonate user error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function getAdminStats(req, res) {
  try {
    const daysParam = parseInt(req.query.days, 10);
    const days = [7, 30].includes(daysParam) ? daysParam : 7;
    const db = await getDb();
    const [users, accounts, cards, loansPending] = await Promise.all([
      db.get(`SELECT COUNT(*) AS total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN status = 'locked' THEN 1 ELSE 0 END) AS locked,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS admins,
        SUM(CASE WHEN role = 'staff' THEN 1 ELSE 0 END) AS staff
        FROM users`),
      db.get('SELECT COUNT(*) AS total, COALESCE(SUM(balance), 0) AS balance_total FROM accounts'),
      db.get('SELECT COUNT(*) AS total FROM card_ops_cases'),
      db.get("SELECT COUNT(*) AS total FROM loans WHERE status = 'submitted'")
    ]);

    const roleRows = await db.all('SELECT role, COUNT(*) AS count FROM users GROUP BY role');
    const statusRows = await db.all('SELECT status, COUNT(*) AS count FROM users GROUP BY status');
    const byRole = {};
    roleRows.forEach(r => { byRole[r.role] = r.count; });
    const byStatus = {};
    statusRows.forEach(r => { byStatus[r.status] = r.count; });

    const newUsersWindow = await db.all(`
      SELECT date(created_at) AS day, COUNT(*) AS count FROM users
      WHERE created_at >= date('now', ?)
      GROUP BY date(created_at) ORDER BY day
    `, [`-${days} days`]);
    const newByDay = new Map(newUsersWindow.map(r => [r.day, r.count]));
    const newUsersWindowFilled = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      newUsersWindowFilled.push({ day: key, count: newByDay.get(key) || 0 });
    }

    res.json({
      success: true,
      data: {
        users: {
          total: users.total || 0,
          active: users.active || 0,
          locked: users.locked || 0,
          admins: users.admins || 0,
          staff: users.staff || 0,
          byRole,
          byStatus,
          newLast7Days: newUsersWindowFilled,
          newWindowDays: days
        },
        accounts: { total: accounts.total || 0, balanceTotal: accounts.balance_total || 0 },
        cardOpsCases: cards.total || 0,
        loansPending: loansPending.total || 0
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

const ACCOUNT_TYPE_LABELS = { checking: 'Thanh toán', savings: 'Tiết kiệm', credit: 'Tín dụng', investment: 'Đầu tư' };
const ACCOUNT_STATUS_LABELS = { active: 'Đang hoạt động', frozen: 'Đang phong tỏa', closed: 'Đã đóng' };

export async function getUserDetail(req, res) {
  try {
    const db = await getDb();
    const user = await db.get(`
      SELECT id, username, full_name, email, phone, role, status,
        failed_login_attempts, locked_until, created_at, updated_at, last_login_at
      FROM users WHERE id = ?
    `, [req.params.userId]);
    if (!user) {
      return res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'Không tìm thấy người dùng' });
    }

    const [accounts, sessions, counts] = await Promise.all([
      db.all(`
        SELECT id, account_number, account_type, currency, balance, available_balance, status, opened_at
        FROM accounts WHERE user_id = ? ORDER BY opened_at DESC
      `, [user.id]),
      db.all(`
        SELECT id, user_agent, ip_address, created_at, expires_at
        FROM sessions WHERE user_id = ? AND expires_at > datetime('now')
        ORDER BY created_at DESC LIMIT 10
      `, [user.id]),
      db.get(`
        SELECT
          (SELECT COUNT(*) FROM sessions WHERE user_id = ?) AS active_sessions,
          (SELECT COALESCE(SUM(balance), 0) FROM accounts WHERE user_id = ?) AS total_balance
      `, [user.id, user.id])
    ]);

    res.json({
      success: true,
      data: {
        user,
        accounts: accounts.map(a => ({
          ...a,
          typeLabel: ACCOUNT_TYPE_LABELS[a.account_type] || a.account_type,
          statusLabel: ACCOUNT_STATUS_LABELS[a.status] || a.status
        })),
        sessions,
        summary: {
          accountCount: accounts.length,
          activeSessions: counts ? counts.active_sessions : 0,
          totalBalance: counts ? counts.total_balance : 0
        }
      }
    });
  } catch (error) {
    console.error('Admin user detail error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function broadcastNotification(req, res) {
  try {
    const db = await getDb();
    const { title, message, type, audience } = req.body || {};
    const finalType = type || 'info';
    const finalAudience = audience || 'all';

    let recipients;
    if (finalAudience === 'selected') {
      // Gửi cho người dùng cụ thể: chỉ nhận tài khoản đang hoạt động,
      // bỏ qua id không tồn tại hoặc đã bị khóa/đóng.
      const ids = [...new Set((req.body.userIds || []).map(String))];
      const placeholders = ids.map(() => '?').join(', ');
      recipients = await db.all(`SELECT id FROM users WHERE status = 'active' AND id IN (${placeholders})`, ...ids);
      if (!recipients.length) {
        return res.status(400).json({ success: false, error: 'NO_RECIPIENTS', message: 'Không có người dùng đang hoạt động nào trong danh sách đã chọn' });
      }
    } else {
      let where = "status = 'active'";
      if (finalAudience === 'customers') where += " AND role = 'customer'";
      if (finalAudience === 'staff') where += " AND role IN ('staff', 'admin')";
      recipients = await db.all(`SELECT id FROM users WHERE ${where}`);
      if (!recipients.length) {
        return res.status(400).json({ success: false, error: 'NO_RECIPIENTS', message: 'Không có người dùng nào trong nhóm nhận thông báo' });
      }
    }

    const cleanTitle = title.trim();
    const cleanMessage = message.trim();
    for (const recipient of recipients) {
      await db.run(`INSERT INTO notifications (id, user_id, type, title, message, reference_type)
         VALUES (?, ?, ?, ?, ?, 'admin_broadcast')`,
        randomUUID(), recipient.id, finalType, cleanTitle, cleanMessage);
    }

    await logAdminAction(req, 'notification.broadcast', 'notification', null, `${cleanTitle} -> ${recipients.length} người dùng${finalAudience === 'selected' ? ' (chọn cụ thể)' : ''}`);
    res.status(201).json({
      success: true,
      message: 'Đã gửi thông báo hệ thống',
      data: { sentTo: recipients.length, audience: finalAudience, type: finalType }
    });
  } catch (error) {
    console.error('Admin broadcast notification error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

function withAccountLabels(row) {
  return row ? {
    ...row,
    typeLabel: ACCOUNT_TYPE_LABELS[row.account_type] || row.account_type,
    statusLabel: ACCOUNT_STATUS_LABELS[row.status] || row.status
  } : row;
}

function accountSelect() {
  return `SELECT a.id, a.user_id, a.account_number, a.account_type, a.currency, a.balance,
    a.available_balance, a.interest_rate, a.status, a.opened_at, a.closed_at, a.updated_at,
    u.username, u.full_name, u.email, u.phone
    FROM accounts a JOIN users u ON u.id = a.user_id`;
}

export async function listAccounts(req, res) {
  try {
    const db = await getDb();
    const { page, limit, offset } = parsePaging(req.query);
    const where = [];
    const params = [];

    if (req.query.search) {
      const term = `%${String(req.query.search).trim()}%`;
      where.push('(a.account_number LIKE ? OR u.username LIKE ? OR u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
      params.push(term, term, term, term, term);
    }
    if (req.query.type && ['checking', 'savings', 'credit', 'investment'].includes(req.query.type)) {
      where.push('a.account_type = ?');
      params.push(req.query.type);
    }
    if (req.query.status && ['active', 'frozen', 'closed'].includes(req.query.status)) {
      where.push('a.status = ?');
      params.push(req.query.status);
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const joinClause = `FROM accounts a JOIN users u ON u.id = a.user_id ${clause}`;
    const total = (await db.get(`SELECT COUNT(*) AS count ${joinClause}`, ...params)).count;
    const rows = await db.all(`${accountSelect()} ${clause} ORDER BY a.opened_at DESC LIMIT ? OFFSET ?`, ...params, limit, offset);
    res.json({
      success: true,
      data: { accounts: rows.map(withAccountLabels), pagination: paginationRes(res, page, limit, total) }
    });
  } catch (error) {
    console.error('Admin list accounts error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function getAccountDetail(req, res) {
  try {
    const db = await getDb();
    const account = await db.get(`${accountSelect()} WHERE a.id = ?`, req.params.accountId);
    if (!account) {
      return res.status(404).json({ success: false, error: 'ACCOUNT_NOT_FOUND', message: 'Không tìm thấy tài khoản' });
    }
    const [recent, counts] = await Promise.all([
      db.all(`SELECT * FROM transactions WHERE account_id = ? ORDER BY created_at DESC LIMIT 10`, account.id),
      db.get(`SELECT COUNT(*) AS tx_count, COALESCE(SUM(CASE WHEN type IN ('credit','transfer_in','refund','interest') THEN amount ELSE 0 END), 0) AS total_in,
        COALESCE(SUM(CASE WHEN type IN ('debit','transfer_out','payment','fee') THEN amount ELSE 0 END), 0) AS total_out
        FROM transactions WHERE account_id = ?`, account.id)
    ]);
    res.json({
      success: true,
      data: {
        account: withAccountLabels(account),
        recentTransactions: recent,
        summary: {
          transactionCount: counts?.tx_count || 0,
          totalIn: counts?.total_in || 0,
          totalOut: counts?.total_out || 0
        }
      }
    });
  } catch (error) {
    console.error('Admin account detail error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function updateAccountStatus(req, res) {
  try {
    const db = await getDb();
    const { accountId } = req.params;
    const { status } = req.body || {};
    const account = await db.get('SELECT * FROM accounts WHERE id = ?', accountId);
    if (!account) {
      return res.status(404).json({ success: false, error: 'ACCOUNT_NOT_FOUND', message: 'Không tìm thấy tài khoản' });
    }
    if (account.status === status) {
      return res.status(400).json({ success: false, error: 'NO_CHANGES', message: 'Tài khoản đang ở trạng thái này' });
    }
    if (account.status === 'closed') {
      return res.status(400).json({ success: false, error: 'ACCOUNT_CLOSED', message: 'Tài khoản đã đóng không thể đổi trạng thái' });
    }
    if (status === 'closed') {
      const balance = Number(account.balance) || 0;
      if (balance > 0) {
        const savingsPeers = await db.get(
          "SELECT COUNT(*) AS c FROM accounts WHERE user_id = ? AND status != 'closed' AND id != ? AND account_type = 'savings'",
          account.user_id, accountId
        );
        if (!savingsPeers || !savingsPeers.c) {
          return res.status(400).json({
            success: false,
            error: 'BALANCE_NOT_ZERO',
            message: 'Tài khoản còn số dư, không thể đóng. Hãy tất toán về tài khoản tiết kiệm khác của khách trước.'
          });
        }
        const peer = await db.get(
          "SELECT * FROM accounts WHERE user_id = ? AND status != 'closed' AND id != ? AND account_type = 'savings' ORDER BY opened_at ASC LIMIT 1",
          account.user_id, accountId
        );
        const now = new Date().toISOString();
        await db.run('UPDATE accounts SET balance = balance - ?, available_balance = available_balance - ?, updated_at = datetime(\'now\') WHERE id = ?', balance, balance, accountId);
        await db.run('UPDATE accounts SET balance = balance + ?, available_balance = available_balance + ?, updated_at = datetime(\'now\') WHERE id = ?', balance, balance, peer.id);
        await db.run(
          `INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, status, created_at)
           VALUES (?, ?, 'debit', ?, ?, 0, ?, 'completed', ?)`,
          randomUUID(), accountId, balance, account.currency || 'VND',
          `Đóng tài khoản: hoàn số dư về tài khoản tiết kiệm ${peer.account_number}`.slice(0, 500), now
        );
        const peerBalance = (await db.get('SELECT balance FROM accounts WHERE id = ?', peer.id))?.balance || 0;
        await db.run(
          `INSERT INTO transactions (id, account_id, type, amount, currency, balance_after, description, status, created_at)
           VALUES (?, ?, 'credit', ?, ?, ?, ?, 'completed', ?)`,
          randomUUID(), peer.id, balance, peer.currency || 'VND', peerBalance,
          `Nhận hoàn số dư khi đóng tài khoản ${account.account_number}`.slice(0, 500), now
        );
      }
      await db.run("UPDATE accounts SET status = 'closed', closed_at = datetime('now'), updated_at = datetime('now') WHERE id = ?", accountId);
      await logAdminAction(req, 'account.close', 'account', accountId, `Đóng tài khoản ${account.account_number}`);
    } else if (status === 'frozen') {
      await db.run("UPDATE accounts SET status = 'frozen', updated_at = datetime('now') WHERE id = ?", accountId);
      await logAdminAction(req, 'account.freeze', 'account', accountId, `Phong tỏa tài khoản ${account.account_number}`);
    } else {
      await db.run("UPDATE accounts SET status = 'active', updated_at = datetime('now') WHERE id = ?", accountId);
      await logAdminAction(req, 'account.unfreeze', 'account', accountId, `Mở phong tỏa tài khoản ${account.account_number}`);
    }
    const updated = await db.get(`${accountSelect()} WHERE a.id = ?`, accountId);
    res.json({ success: true, message: 'Đã cập nhật trạng thái tài khoản', data: { account: withAccountLabels(updated) } });
  } catch (error) {
    console.error('Admin update account status error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

const TX_IN_TYPES = ['credit', 'transfer_in', 'refund', 'interest'];

export async function listTransactions(req, res) {
  try {
    const db = await getDb();
    const { page, limit, offset } = parsePaging(req.query);
    const where = [];
    const params = [];

    if (req.query.search) {
      const term = `%${String(req.query.search).trim()}%`;
      where.push('(t.description LIKE ? OR a.account_number LIKE ? OR u.username LIKE ? OR u.full_name LIKE ? OR t.counterparty_account LIKE ? OR t.counterparty_name LIKE ?)');
      params.push(term, term, term, term, term, term);
    }
    if (req.query.type && ['debit', 'credit', 'transfer_in', 'transfer_out', 'payment', 'refund', 'fee', 'interest'].includes(req.query.type)) {
      where.push('t.type = ?');
      params.push(req.query.type);
    }
    if (req.query.accountId) {
      where.push('t.account_id = ?');
      params.push(String(req.query.accountId));
    }
    if (req.query.fromDate) {
      where.push('date(t.created_at) >= date(?)');
      params.push(String(req.query.fromDate));
    }
    if (req.query.toDate) {
      where.push('date(t.created_at) <= date(?)');
      params.push(String(req.query.toDate));
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const fromClause = `FROM transactions t JOIN accounts a ON a.id = t.account_id JOIN users u ON u.id = a.user_id ${clause}`;
    const total = (await db.get(`SELECT COUNT(*) AS count ${fromClause}`, ...params)).count;
    const rows = await db.all(
      `SELECT t.*, a.account_number, a.account_type, u.username, u.full_name
       ${fromClause} ORDER BY t.created_at DESC, t.rowid DESC LIMIT ? OFFSET ?`,
      ...params, limit, offset
    );
    const summary = await db.get(
      `SELECT COUNT(*) AS count,
         COALESCE(SUM(CASE WHEN t.type IN (${TX_IN_TYPES.map(() => '?').join(',')}) THEN t.amount ELSE 0 END), 0) AS total_in,
         COALESCE(SUM(CASE WHEN t.type NOT IN (${TX_IN_TYPES.map(() => '?').join(',')}) THEN t.amount ELSE 0 END), 0) AS total_out
       ${fromClause}`,
      ...params, ...TX_IN_TYPES, ...TX_IN_TYPES
    );
    res.json({
      success: true,
      data: {
        transactions: rows,
        summary: { count: Number(summary?.count) || 0, totalIn: Number(summary?.total_in) || 0, totalOut: Number(summary?.total_out) || 0 },
        pagination: paginationRes(res, page, limit, total)
      }
    });
  } catch (error) {
    console.error('Admin list transactions error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}

export async function listAuditLogs(req, res) {
  try {
    const db = await getDb();
    const { page, limit, offset } = parsePaging(req.query);
    const where = [];
    const params = [];

    if (req.query.action) {
      where.push('action LIKE ?');
      params.push(`%${String(req.query.action).trim()}%`);
    }
    if (req.query.search) {
      const term = `%${String(req.query.search).trim()}%`;
      where.push('(actor_username LIKE ? OR detail LIKE ? OR target_id LIKE ?)');
      params.push(term, term, term);
    }

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = (await db.get(`SELECT COUNT(*) AS count FROM admin_audit_logs ${clause}`, ...params)).count;
    const logs = await db.all(`
      SELECT id, actor_id, actor_username, action, target_type, target_id, detail, created_at
      FROM admin_audit_logs ${clause} ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?
    `, ...params, limit, offset);

    res.json({ success: true, data: { logs, pagination: paginationRes(res, page, limit, total) } });
  } catch (error) {
    console.error('Admin audit logs error:', error);
    res.status(500).json({ success: false, error: 'SERVER_ERROR', message: 'Lỗi máy chủ' });
  }
}
