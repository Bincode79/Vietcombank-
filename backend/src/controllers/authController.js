import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { getDb } from '../config/database.js';
import { generateTokens, hashRefreshToken, storeRefreshToken, revokeRefreshToken, revokeAllUserSessions } from '../middleware/auth.js';
import { BCRYPT_ROUNDS } from '../config/env.js';

export async function register(req, res) {
  try {
    const { username, email, phone, password, fullName, dateOfBirth, cccd, address } = req.body;
    const db = await getDb();

    // Check if user already exists
    const existing = await db.get('SELECT id FROM users WHERE username = ? OR email = ? OR phone = ? OR cccd = ?', username, email, phone, cccd);
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'USER_EXISTS',
        message: 'Tên đăng nhập, email, số điện thoại hoặc CCCD đã được sử dụng'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // Create user
    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    
    await db.run(`
      INSERT INTO users (id, username, email, phone, password_hash, full_name, date_of_birth, cccd, address, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, userId, username, email, phone, passwordHash, fullName, dateOfBirth, cccd, address, now, now);

    // Create default checking account
    const accountId = crypto.randomUUID();
    const accountNumber = 'VCB' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    
    await db.run(`
      INSERT INTO accounts (id, user_id, account_number, account_type, currency, balance, available_balance, status, opened_at)
      VALUES (?, ?, ?, 'checking', 'VND', 0, 0, 'active', ?)
    `, accountId, userId, accountNumber, now);

    // Create default savings account
    const savingsAccountId = crypto.randomUUID();
    const savingsAccountNumber = 'VCB' + Date.now().toString().slice(-10) + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    
    await db.run(`
      INSERT INTO accounts (id, user_id, account_number, account_type, currency, balance, available_balance, status, opened_at)
      VALUES (?, ?, ?, 'savings', 'VND', 0, 0, 'active', ?)
    `, savingsAccountId, userId, savingsAccountNumber, now);

    // Create user settings
    await db.run(`
      INSERT INTO user_settings (id, user_id) VALUES (?, ?)
    `, crypto.randomUUID(), userId);

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens({ id: userId, username, role: 'customer' });
    await storeRefreshToken(userId, refreshToken, req);

    // Return user data (without password)
    const user = await db.get('SELECT id, username, email, phone, full_name, date_of_birth, cccd, address, role, status, created_at FROM users WHERE id = ?', userId);

    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công',
      data: {
        user,
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ, vui lòng thử lại sau'
    });
  }
}

export async function login(req, res) {
  try {
    const { username, password, remember } = req.body;
    const db = await getDb();

    // Find user by username, email, or phone
    const user = await db.get(`
      SELECT id, username, email, phone, password_hash, full_name, role, status, failed_login_attempts, locked_until
      FROM users 
      WHERE username = ? COLLATE NOCASE OR email = ? COLLATE NOCASE OR phone = ?
    `, username, username, username);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_CREDENTIALS',
        message: 'Tên đăng nhập hoặc mật khẩu không chính xác'
      });
    }

    // Check if account is locked. A lock whose locked_until has passed
    // auto-unlocks (reset attempts + status) so the user is not locked forever.
    const lockExpired = user.locked_until && new Date(user.locked_until) <= new Date();
    if (lockExpired && user.status === 'locked') {
      await db.run('UPDATE users SET failed_login_attempts = 0, locked_until = NULL, status = ? WHERE id = ?', 'active', user.id);
      user.status = 'active';
      user.locked_until = null;
      user.failed_login_attempts = 0;
    }
    if (user.status === 'locked' || (user.locked_until && new Date(user.locked_until) > new Date())) {
      return res.status(403).json({
        success: false,
        error: 'ACCOUNT_LOCKED',
        message: 'Tài khoản đã bị khóa, vui lòng liên hệ ngân hàng'
      });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      // Increment failed attempts
      const attempts = (user.failed_login_attempts || 0) + 1;
      let lockedUntil = null;
      
      if (attempts >= 5) {
        lockedUntil = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // Lock for 30 minutes
        await db.run('UPDATE users SET failed_login_attempts = ?, locked_until = ?, status = ? WHERE id = ?', attempts, lockedUntil, 'locked', user.id);
      } else {
        await db.run('UPDATE users SET failed_login_attempts = ? WHERE id = ?', attempts, user.id);
      }

      return res.status(401).json({
        success: false,
        error: 'INVALID_CREDENTIALS',
        message: 'Tên đăng nhập hoặc mật khẩu không chính xác'
      });
    }

    // Reset failed attempts on successful login
    await db.run('UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, status = ? WHERE id = ?', new Date().toISOString(), 'active', user.id);

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens({ 
      id: user.id, 
      username: user.username, 
      role: user.role 
    });
    await storeRefreshToken(user.id, refreshToken, req);

    // Return user data (without password)
    const { password_hash, ...userData } = user;
    delete userData.failed_login_attempts;
    delete userData.locked_until;

    res.json({
      success: true,
      message: 'Đăng nhập thành công',
      data: {
        user: userData,
        accessToken,
        refreshToken
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ, vui lòng thử lại sau'
    });
  }
}

export async function logout(req, res) {
  try {
    const { refreshToken } = req.body;
    
    if (req.user && req.user.id && refreshToken) {
      await revokeRefreshToken(req.user.id, refreshToken);
    }

    res.json({
      success: true,
      message: 'Đăng xuất thành công'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function logoutAll(req, res) {
  try {
    if (req.user && req.user.id) {
      await revokeAllUserSessions(req.user.id);
    }

    res.json({
      success: true,
      message: 'Đăng xuất khỏi tất cả thiết bị thành công'
    });
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function refreshToken(req, res) {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'MISSING_REFRESH_TOKEN',
        message: 'Refresh token không được cung cấp'
      });
    }

    const db = await getDb();
    const tokenHash = hashRefreshToken(refreshToken);
    
    const session = await db.get(`
      SELECT s.*, u.username, u.role, u.status 
      FROM sessions s
      JOIN users u ON s.user_id = u.id
      WHERE s.refresh_token_hash = ? AND s.expires_at > datetime('now')
    `, tokenHash);

    if (!session) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token không hợp lệ hoặc đã hết hạn'
      });
    }

    if (session.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: 'ACCOUNT_INACTIVE',
        message: 'Tài khoản không hoạt động'
      });
    }

    // Revoke old refresh token
    await revokeRefreshToken(session.user_id, refreshToken);

    // Generate new tokens
    const tokens = generateTokens({ 
      id: session.user_id, 
      username: session.username, 
      role: session.role 
    });
    await storeRefreshToken(session.user_id, tokens.refreshToken, req);

    res.json({
      success: true,
      data: tokens
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getProfile(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'Không tìm thấy người dùng'
      });
    }

    const db = await getDb();
    const user = await db.get(`
      SELECT id, username, email, phone, full_name, date_of_birth, cccd, address, role, status, last_login_at, created_at
      FROM users WHERE id = ?
    `, req.currentUser.id);

    // Get accounts summary
    const accounts = await db.all(`
      SELECT id, account_number, account_type, currency, balance, available_balance, status
      FROM accounts WHERE user_id = ? AND status != 'closed'
    `, req.currentUser.id);

    res.json({
      success: true,
      data: {
        user,
        accounts
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function updateProfile(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'Không tìm thấy người dùng'
      });
    }

    const { fullName, email, phone, address, dateOfBirth } = req.body;
    const db = await getDb();

    // Check uniqueness
    if (email && email !== req.currentUser.email) {
      const exists = await db.get('SELECT id FROM users WHERE email = ? AND id != ?', email, req.currentUser.id);
      if (exists) {
        return res.status(409).json({
          success: false,
          error: 'EMAIL_EXISTS',
          message: 'Email đã được sử dụng'
        });
      }
    }

    if (phone && phone !== req.currentUser.phone) {
      const exists = await db.get('SELECT id FROM users WHERE phone = ? AND id != ?', phone, req.currentUser.id);
      if (exists) {
        return res.status(409).json({
          success: false,
          error: 'PHONE_EXISTS',
          message: 'Số điện thoại đã được sử dụng'
        });
      }
    }

    await db.run(`
      UPDATE users 
      SET full_name = COALESCE(?, full_name),
          email = COALESCE(?, email),
          phone = COALESCE(?, phone),
          address = COALESCE(?, address),
          date_of_birth = COALESCE(?, date_of_birth),
          updated_at = datetime('now')
      WHERE id = ?
    `, fullName, email, phone, address, dateOfBirth, req.currentUser.id);

    const user = await db.get(`
      SELECT id, username, email, phone, full_name, date_of_birth, cccd, address, role, status, created_at
      FROM users WHERE id = ?
    `, req.currentUser.id);

    res.json({
      success: true,
      message: 'Cập nhật thông tin thành công',
      data: { user }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function changePassword(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'Không tìm thấy người dùng'
      });
    }

    const { currentPassword, newPassword } = req.body;
    const db = await getDb();

    const user = await db.get('SELECT password_hash FROM users WHERE id = ?', req.currentUser.id);
    const validPassword = await bcrypt.compare(currentPassword, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_CURRENT_PASSWORD',
        message: 'Mật khẩu hiện tại không chính xác'
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await db.run('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?', newPasswordHash, req.currentUser.id);

    // Revoke all sessions except current (force re-login on other devices)
    await revokeAllUserSessions(req.currentUser.id);

    res.json({
      success: true,
      message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại trên các thiết bị khác.'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getSessions(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'Không tìm thấy người dùng'
      });
    }

    const db = await getDb();
    const sessions = await db.all(`
      SELECT id, user_agent, ip_address, created_at, expires_at
      FROM sessions WHERE user_id = ? AND expires_at > datetime('now')
      ORDER BY created_at DESC
    `, req.currentUser.id);

    res.json({
      success: true,
      data: { sessions }
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function revokeSession(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(404).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'Không tìm thấy người dùng'
      });
    }

    const { sessionId } = req.params;
    const db = await getDb();
    
    const session = await db.get('SELECT id FROM sessions WHERE id = ? AND user_id = ?', sessionId, req.currentUser.id);
    
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'SESSION_NOT_FOUND',
        message: 'Phiên đăng nhập không tồn tại'
      });
    }

    await db.run('DELETE FROM sessions WHERE id = ?', sessionId);

    res.json({
      success: true,
      message: 'Đã thu hồi phiên đăng nhập'
    });
  } catch (error) {
    console.error('Revoke session error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}