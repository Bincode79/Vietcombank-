import express from 'express';
import {
  getBillers,
  payBill,
  getBillPaymentHistory,
  topupPhone
} from '../controllers/paymentsController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { accountValidators, paginationValidators } from '../middleware/validation.js';

const router = express.Router();

// Public route
router.get('/billers', getBillers);

// Protected routes
router.use(authenticateToken);
router.use(attachUser);
router.post('/pay-bill', accountValidators.payBill, payBill);
router.get('/history', paginationValidators, getBillPaymentHistory);
router.post('/topup', topupPhone);

export default router;