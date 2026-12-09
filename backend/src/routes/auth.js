import express from 'express';
import { 
  register, 
  login, 
  logout, 
  logoutAll, 
  refreshToken, 
  getProfile, 
  updateProfile, 
  changePassword, 
  getSessions, 
  revokeSession 
} from '../controllers/authController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { authValidators } from '../middleware/validation.js';

const router = express.Router();

// Public routes
router.post('/register', authValidators.register, register);
router.post('/login', authValidators.login, login);
router.post('/refresh', refreshToken);

// Protected routes
router.post('/logout', authenticateToken, attachUser, logout);
router.post('/logout-all', authenticateToken, attachUser, logoutAll);
router.get('/profile', authenticateToken, attachUser, getProfile);
router.put('/profile', authenticateToken, attachUser, updateProfile);
router.put('/change-password', authenticateToken, attachUser, authValidators.changePassword, changePassword);
router.get('/sessions', authenticateToken, attachUser, getSessions);
router.delete('/sessions/:sessionId', authenticateToken, attachUser, revokeSession);

export default router;