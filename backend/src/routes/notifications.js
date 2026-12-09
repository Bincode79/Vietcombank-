import express from 'express';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount
} from '../controllers/notificationsController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { notificationValidators } from '../middleware/validation.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);
router.use(attachUser);

router.get('/', notificationValidators.list, getNotifications);
router.get('/unread-count', getUnreadCount);
router.put('/read-all', notificationValidators.markAllRead, markAllNotificationsRead);
router.put('/:id/read', notificationValidators.markRead, markNotificationRead);

export default router;
