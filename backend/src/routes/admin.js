import express from 'express';
import {
  listUsers,
  updateUser,
  revokeUserSessions,
  getUserDetail,
  getAdminStats
} from '../controllers/adminController.js';
import { authenticateToken, attachUser, requireRole } from '../middleware/auth.js';
import { adminValidators } from '../middleware/validation.js';

const router = express.Router();

router.use(authenticateToken, attachUser, requireRole('admin'));

router.get('/stats', adminValidators.stats, getAdminStats);
router.get('/users', adminValidators.listUsers, listUsers);
router.put('/users/:userId', adminValidators.updateUser, updateUser);
router.post('/users/:userId/revoke-sessions', adminValidators.userId, revokeUserSessions);
router.get('/users/:userId', adminValidators.userId, getUserDetail);

export default router;
