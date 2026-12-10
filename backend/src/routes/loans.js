import express from 'express';
import {
  getLoanProducts,
  getUserLoans,
  applyForLoan,
  getRepaymentSchedule,
  makeRepayment,
  approveLoan,
  getPendingLoanApplications
} from '../controllers/loansController.js';
import { authenticateToken, attachUser, requireRole } from '../middleware/auth.js';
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

// Staff/Admin only - Loan approval workflow
router.get('/pending', requireRole('staff', 'admin'), getPendingLoanApplications);
router.put('/:loanId/approve', requireRole('staff', 'admin'), approveLoan);

export default router;