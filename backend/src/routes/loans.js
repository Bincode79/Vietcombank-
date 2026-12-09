import express from 'express';
import {
  getLoanProducts,
  getUserLoans,
  applyForLoan,
  getRepaymentSchedule,
  makeRepayment
} from '../controllers/loansController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { loanValidators, paginationValidators } from '../middleware/validation.js';

const router = express.Router();

// Public route
router.get('/products', getLoanProducts);

// Protected routes
router.use(authenticateToken);
router.use(attachUser);
router.get('/', getUserLoans);
router.post('/apply', applyForLoan);
router.get('/:loanId/schedule', loanValidators.getRepaymentSchedule, getRepaymentSchedule);
router.post('/:loanId/repay', makeRepayment);

export default router;