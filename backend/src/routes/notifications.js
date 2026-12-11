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
const cleanMessage = v => typeof v === 'string' ? v.trim().slice(0, 1000) : '';
const topicLabel = key => topics.get(key) || 'Yêu cầu hỗ trợ';
router.post('/support', rateLimit({ windowMs: 60000, max: 5 }), async (req, res, next) => {
  const guestMessage = cleanMessage(req.body?.message);
  const topicKey = typeof req.body?.topic === 'string' ? req.body.topic : '';
  const topic = guestMessage || topics.get(topicKey);
  if (!topic) return res.status(400).json({ message: 'Chọn chủ đề hỗ trợ.' });
  try {
    const db = await getDb();
    const token = randomBytes(32).toString('hex');
    const requestId = digest(token);
    const result = await db.run(`INSERT INTO notifications (id, user_id, type, title, message, reference_type, reference_id)
      SELECT lower(hex(randomblob(16))), id, 'info', 'Yêu cầu từ chat trang chủ', ?, 'support', ?
      FROM users WHERE role = 'admin' AND status = 'active'`, topic, requestId);
    if (!result.changes) return res.status(503).json({ message: 'Chưa có Admin tiếp nhận.' });
    await db.run(`INSERT INTO support_messages (id, request_id, sender, message)
      VALUES (lower(hex(randomblob(16))), ?, 'guest', ?)`, requestId, topic);
    await db.run(`INSERT INTO support_guest_info (request_id, name, phone, topic)
      VALUES (?, ?, ?, ?) ON CONFLICT(request_id) DO NOTHING`, requestId, String(req.body?.name || '').trim().slice(0, 80), String(req.body?.phone || '').trim().slice(0, 20), topicLabel(topicKey));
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
    const messages = await db.all(`SELECT sender, message, created_at FROM support_messages
      WHERE request_id = ? ORDER BY created_at ASC, rowid ASC LIMIT 100`, digest(token));
    res.set('Cache-Control','no-store').json({ reply: item.reply, messages: messages.length ? messages : null });
  } catch (error) { next(error); }
});
router.post('/support/message', rateLimit({ windowMs: 60000, max: 30 }), async (req, res, next) => {
  const token = req.body?.token;
  const message = cleanMessage(req.body?.message);
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) || !message) return res.sendStatus(400);
  try {
    const db = await getDb();
    const requestId = digest(token);
    const exists = await db.get(`SELECT 1 AS ok FROM notifications WHERE reference_type = 'support' AND reference_id = ? LIMIT 1`, requestId);
    if (!exists) return res.sendStatus(404);
    await db.run(`INSERT INTO support_messages (id, request_id, sender, message) VALUES (lower(hex(randomblob(16))), ?, 'guest', ?)`, requestId, message);
    res.set('Cache-Control', 'no-store').json({ success: true });
  } catch (error) { next(error); }
});

router.use(authenticateToken);
router.use(attachUser);

router.get('/support', async (req, res, next) => {
  if (req.currentUser?.role !== 'admin' || req.currentUser.status !== 'active') return res.sendStatus(403);
  try {
    const db = await getDb();
    const items = await db.all(`SELECT n.message, n.created_at, n.reference_id, r.message AS reply,
      g.name AS guest_name, g.phone AS guest_phone, g.topic AS guest_topic,
      (SELECT COUNT(*) FROM support_messages m WHERE m.request_id = n.reference_id AND m.sender = 'guest') AS guest_count,
      (SELECT m.message FROM support_messages m WHERE m.request_id = n.reference_id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_message,
      (SELECT m.created_at FROM support_messages m WHERE m.request_id = n.reference_id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_at
      FROM notifications n
      LEFT JOIN support_replies r ON r.request_id = n.reference_id
      LEFT JOIN support_guest_info g ON g.request_id = n.reference_id
      WHERE n.user_id = ? AND n.reference_type = 'support' ORDER BY COALESCE(last_at, n.created_at) DESC, n.rowid DESC LIMIT 50`, req.currentUser.id);
    res.json({ items, answers });
  } catch (error) { next(error); }
});

router.get('/support/thread/:requestId', async (req, res, next) => {
  if (req.currentUser?.role !== 'admin' || req.currentUser.status !== 'active') return res.sendStatus(403);
  const requestId = req.params.requestId;
  if (typeof requestId !== 'string' || !/^[a-f0-9]{64}$/.test(requestId)) return res.sendStatus(400);
  try {
    const db = await getDb();
    const owned = await db.get(`SELECT 1 AS ok FROM notifications WHERE user_id = ? AND reference_type = 'support' AND reference_id = ? LIMIT 1`, req.currentUser.id, requestId);
    if (!owned) return res.sendStatus(404);
    const messages = await db.all(`SELECT sender, message, created_at FROM support_messages WHERE request_id = ? ORDER BY created_at ASC, rowid ASC LIMIT 200`, requestId);
    const guest = await db.get(`SELECT name, phone, topic FROM support_guest_info WHERE request_id = ?`, requestId);
    const legacy = await db.get(`SELECT message AS reply FROM support_replies WHERE request_id = ?`, requestId);
    res.json({ messages, guest: guest || null, reply: legacy ? legacy.reply : null });
  } catch (error) { next(error); }
});

router.post('/support/admin-message', rateLimit({ windowMs: 60000, max: 60 }), async (req, res, next) => {
  if (req.currentUser?.role !== 'admin' || req.currentUser.status !== 'active') return res.sendStatus(403);
  const requestId = req.body?.requestId;
  const message = cleanMessage(req.body?.message);
  if (typeof requestId !== 'string' || !/^[a-f0-9]{64}$/.test(requestId) || !message) return res.sendStatus(400);
  try {
    const db = await getDb();
    const owned = await db.get(`SELECT 1 AS ok FROM notifications WHERE user_id = ? AND reference_type = 'support' AND reference_id = ? LIMIT 1`, req.currentUser.id, requestId);
    if (!owned) return res.sendStatus(404);
    await db.run(`INSERT INTO support_messages (id, request_id, sender, message) VALUES (lower(hex(randomblob(16))), ?, 'admin', ?)`, requestId, message);
    res.json({ success: true });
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
    await db.run(`INSERT INTO support_messages (id, request_id, sender, message) VALUES (lower(hex(randomblob(16))), ?, 'admin', ?)`, requestId, answer).catch(() => {});
    res.json({ success: true });
  } catch (error) { next(error); }
});

router.get('/', notificationValidators.list, getNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', notificationValidators.markAllRead, markAllNotificationsRead);
router.put('/:id/read', notificationValidators.markRead, markNotificationRead);

export default router;
