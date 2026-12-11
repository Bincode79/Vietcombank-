import express from 'express';
import {
  listUsers,
  updateUser,
  revokeUserSessions,
  impersonateUser,
  getUserDetail,
  listAccounts,
  getAccountDetail,
  updateAccountStatus,
  listTransactions,
  getAdminStats,
  broadcastNotification,
  listAuditLogs
} from '../controllers/adminController.js';
import {
  listAdminArticles,
  createAdminArticle,
  updateAdminArticle,
  deleteAdminArticle
} from '../controllers/adminNewsController.js';
import { authenticateToken, attachUser, requireRole } from '../middleware/auth.js';
import { adminValidators } from '../middleware/validation.js';

const router = express.Router();

router.use(authenticateToken, attachUser, requireRole('admin'));

router.get('/stats', adminValidators.stats, getAdminStats);
router.get('/users', adminValidators.listUsers, listUsers);
router.put('/users/:userId', adminValidators.updateUser, updateUser);
router.post('/users/:userId/revoke-sessions', adminValidators.userId, revokeUserSessions);
router.post('/users/:userId/impersonate', adminValidators.userId, impersonateUser);
router.get('/users/:userId', adminValidators.userId, getUserDetail);
router.post('/notifications/broadcast', adminValidators.broadcast, broadcastNotification);
router.get('/accounts', adminValidators.listAccounts, listAccounts);
router.get('/accounts/:accountId', adminValidators.accountId, getAccountDetail);
router.put('/accounts/:accountId/status', adminValidators.updateAccountStatus, updateAccountStatus);
router.get('/transactions', adminValidators.listTransactions, listTransactions);
router.get('/audit-logs', adminValidators.listAuditLogs, listAuditLogs);
router.get('/articles', adminValidators.listArticles, listAdminArticles);
router.post('/articles', adminValidators.createArticle, createAdminArticle);
router.put('/articles/:articleId', adminValidators.updateArticle, updateAdminArticle);
router.delete('/articles/:articleId', adminValidators.articleId, deleteAdminArticle);

export default router;
