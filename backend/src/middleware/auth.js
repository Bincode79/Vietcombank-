import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { JWT_SECRET } from '../config/env.js';
import { getDb } from '../config/database.js';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: 'MISSING_TOKEN', 
      message: 'Token xác thực không được cung cấp' 
    });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          success: false, 
          error: 'TOKEN_EXPIRED', 
          message: 'Token đã hết hạn, vui lòng đăng nhập lại' 
        });
      }
      return res.status(403).json({ 
        success: false, 
        error: 'INVALID_TOKEN', 
        message: 'Token không hợp lệ' 
      });
    }
    req.user = decoded;
    next();
  });
}

export function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      req.user = null;
    } else {
      req.user = decoded;
    }
    next();
  });
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        error: 'UNAUTHORIZED', 
        message: 'Chưa đăng nhập' 
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        error: 'FORBIDDEN', 
        message: 'Không có quyền truy cập' 
      });
    }
    next();
  };
}

export async function attachUser(req, res, next) {
  if (req.user && req.user.id) {
    const db = await getDb();
    const user = await db.get('SELECT id, username, email, phone, full_name, role, status FROM users WHERE id = ?', req.user.id);
    if (user) {
      req.currentUser = user;
    }
  }
  next();
}

export function generateTokens(user) {
  const accessToken = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  
  const refreshToken = jwt.sign(
    { id: user.id, type: 'refresh' },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
  
  return { accessToken, refreshToken };
}

export function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function storeRefreshToken(userId, refreshToken, req) {
  const db = await getDb();
  const tokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  
  const sessionId = crypto.randomUUID();
  await db.run(`
    INSERT INTO sessions (id, user_id, refresh_token_hash, user_agent, ip_address, expires_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `, sessionId, userId, tokenHash, req.get('user-agent'), req.ip, expiresAt);
  
  return sessionId;
}

export async function revokeRefreshToken(userId, refreshToken) {
  const db = await getDb();
  const tokenHash = hashRefreshToken(refreshToken);
  await db.run('DELETE FROM sessions WHERE user_id = ? AND refresh_token_hash = ?', userId, tokenHash);
}

export async function revokeAllUserSessions(userId) {
  const db = await getDb();
  await db.run('DELETE FROM sessions WHERE user_id = ?', userId);
}