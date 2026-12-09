import express from 'express';
import {
  getSavingsProducts,
  getUserSavings,
  createSavings,
  closeSavings
} from '../controllers/savingsController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { savingsValidators, paginationValidators } from '../middleware/validation.js';

const router = express.Router();

// Public route
router.get('/products', getSavingsProducts);

// Protected routes
router.use(authenticateToken);
router.use(attachUser);
router.get('/', getUserSavings);
router.post('/', savingsValidators.create, createSavings);
router.post('/:savingsId/close', closeSavings);

export default router;