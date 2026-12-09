import { getDb } from '../config/database.js';

export async function getNotifications(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { is_read, page = 1, limit = 20 } = req.query;
    const db = await getDb();

    let query = `
      SELECT id, type, title, message, reference_id, reference_type, is_read, created_at, read_at
      FROM notifications WHERE user_id = ?
    `;
    const params = [req.currentUser.id];

    if (is_read !== undefined) {
      query += ' AND is_read = ?';
      params.push(is_read === 'true' || is_read === '1' ? 1 : 0);
    }

    query += ' ORDER BY created_at DESC';

    const countQuery = query.replace(
      'SELECT id, type, title, message, reference_id, reference_type, is_read, created_at, read_at',
      'SELECT COUNT(*) as count'
    );
    const total = (await db.get(countQuery, ...params)).count;

    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const notifications = await db.all(query, ...params);

    const unread = await db.get('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0', req.currentUser.id);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount: unread.count,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function markNotificationRead(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const { id } = req.params;
    const db = await getDb();
    const now = new Date().toISOString();

    const notification = await db.get('SELECT id, is_read FROM notifications WHERE id = ? AND user_id = ?', id, req.currentUser.id);
    if (!notification) {
      return res.status(404).json({
        success: false,
        error: 'NOTIFICATION_NOT_FOUND',
        message: 'Không tìm thấy thông báo'
      });
    }

    await db.run('UPDATE notifications SET is_read = 1, read_at = ? WHERE id = ?', now, id);

    res.json({
      success: true,
      message: 'Đã đánh dấu thông báo là đã đọc'
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function markAllNotificationsRead(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const now = new Date().toISOString();

    const result = await db.run('UPDATE notifications SET is_read = 1, read_at = ? WHERE user_id = ? AND is_read = 0', now, req.currentUser.id);

    res.json({
      success: true,
      message: 'Đã đánh dấu tất cả thông báo là đã đọc',
      data: { updatedCount: result.changes }
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}

export async function getUnreadCount(req, res) {
  try {
    if (!req.currentUser) {
      return res.status(401).json({
        success: false,
        error: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập'
      });
    }

    const db = await getDb();
    const result = await db.get('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0', req.currentUser.id);

    res.json({
      success: true,
      data: { unreadCount: result.count }
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      success: false,
      error: 'SERVER_ERROR',
      message: 'Lỗi máy chủ'
    });
  }
}
