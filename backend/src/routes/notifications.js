import express from 'express';
import { randomBytes, createHash } from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { getDb } from '../config/database.js';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount
} from '../controllers/notificationsController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { notificationValidators } from '../middleware/validation.js';

const router = express.Router();

const topics = new Map([
  ['cards', 'Sản phẩm thẻ'],
  ['register', 'Đăng ký thẻ online'],
  ['digibank', 'VCB Digibank'],
  ['lookup', 'Tra cứu hồ sơ'],
  ['news', 'Tin tức và ưu đãi'],
  ['support', 'Hỗ trợ & liên hệ'],
  ['cardsSection', 'Sản phẩm thẻ'],
  ['newsSection', 'Tin tức và ưu đãi']
]);
const answers = [
  'Admin đã tiếp nhận yêu cầu của bạn.',
  'Bạn có thể xem chi tiết trong mục Sản phẩm thẻ trên trang chủ.',
  'Bạn có thể xem thông tin mới nhất trong mục Tin tức và ưu đãi.'
];
const digest = token => createHash('sha256').update(token).digest('hex');
router.post('/support', rateLimit({ windowMs: 60000, max: 5 }), async (req, res, next) => {
  const topic = topics.get(req.body?.topic);
  if (!topic) return res.status(400).json({ message: 'Chọn chủ đề hỗ trợ.' });
  try {
    const db = await getDb();
    const token = randomBytes(32).toString('hex');
    const result = await db.run(`INSERT INTO notifications (id, user_id, type, title, message, reference_type, reference_id)
      SELECT lower(hex(randomblob(16))), id, 'info', 'Yêu cầu từ chat trang chủ', ?, 'support', ?
      FROM users WHERE role = 'admin' AND status = 'active'`, topic, digest(token));
    if (!result.changes) return res.status(503).json({ message: 'Chưa có Admin tiếp nhận.' });
    res.set('Cache-Control', 'no-store').status(201).json({ success: true, token });
  } catch (error) { next(error); }
});

// All routes require authentication
router.post('/support/status', async (req, res, next) => {
  const token = req.body?.token;
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return res.sendStatus(400);
  try {
    const db = await getDb();
    const item = await db.get(`SELECT r.message AS reply FROM notifications n
      LEFT JOIN support_replies r ON r.request_id = n.reference_id
      WHERE n.reference_type = 'support' AND n.reference_id = ? LIMIT 1`, digest(token));
    if (!item) return res.sendStatus(404);
    res.set('Cache-Control','no-store').json(item);
  } catch (error) { next(error); }
});
router.use(authenticateToken);
router.use(attachUser);

router.get('/support', async (req, res, next) => {
  if (req.currentUser?.role !== 'admin' || req.currentUser.status !== 'active') return res.sendStatus(403);
  try {
    const db = await getDb();
    const items = await db.all(`SELECT n.message, n.created_at, n.reference_id, r.message AS reply FROM notifications n
      LEFT JOIN support_replies r ON r.request_id = n.reference_id
      WHERE n.user_id = ? AND n.reference_type = 'support' ORDER BY n.created_at DESC, n.rowid DESC LIMIT 50`, req.currentUser.id);
    res.json({ items, answers });
  } catch (error) { next(error); }
});

router.post('/support/reply', async (req, res, next) => {
  if (req.currentUser?.role !== 'admin' || req.currentUser.status !== 'active') return res.sendStatus(403);
  const { requestId, answer } = req.body || {};
  if (typeof requestId !== 'string' || !answers.includes(answer)) return res.sendStatus(400);
  try {
    const db = await getDb();
    const result = await db.run(`INSERT OR IGNORE INTO support_replies(request_id, message)
      SELECT reference_id, ? FROM notifications WHERE user_id = ? AND reference_type = 'support' AND reference_id = ?`,
      answer, req.currentUser.id, requestId);
    if (!result.changes) return res.status(409).json({ message: 'Yêu cầu đã được xử lý hoặc không còn khả dụng.' });
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.get('/', notificationValidators.list, getNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', notificationValidators.markAllRead, markAllNotificationsRead);
router.put('/:id/read', notificationValidators.markRead, markNotificationRead);

export default router;
