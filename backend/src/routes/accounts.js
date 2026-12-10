import express from 'express';
import {
  getAccounts,
  getAccountById,
  getTransactions,
  getAccountStats,
  transfer,
  verifyTransferOTP,
  getTransferHistory
} from '../controllers/accountsController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { accountValidators, paginationValidators } from '../middleware/validation.js';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);
router.use(attachUser);

router.get('/', getAccounts);
router.get('/stats', getAccountStats);
router.get('/:accountId', getAccountById);
router.get('/:accountId/transactions', accountValidators.getTransactions, getTransactions);
router.post('/transfer', accountValidators.transfer, transfer);
router.post('/transfer/verify-otp', accountValidators.transferOTP, verifyTransferOTP);
router.get('/transfers/history', paginationValidators, getTransferHistory);

export default router;