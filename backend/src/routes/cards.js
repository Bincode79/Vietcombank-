import express from 'express';
import {
  getCardCatalog,
  getCardById,
  applyForCard,
  getUserApplications,
  getUserCards,
  toggleCardStatus,
  setCardLimit,
  repayCreditCard
} from '../controllers/cardsController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { cardValidators, paginationValidators } from '../middleware/validation.js';

const router = express.Router();

// Public routes
router.get('/', paginationValidators, getCardCatalog);
router.get('/:id', cardValidators.getById, getCardById);

// Protected routes
router.post('/apply', authenticateToken, attachUser, cardValidators.apply, applyForCard);
router.get('/my/applications', authenticateToken, attachUser, getUserApplications);
router.get('/my/cards', authenticateToken, attachUser, getUserCards);
router.put('/my/cards/:cardId/status', authenticateToken, attachUser, cardValidators.toggleStatus, toggleCardStatus);
router.put('/my/cards/:cardId/limits', authenticateToken, attachUser, setCardLimit);
router.post('/my/cards/:cardId/repay', authenticateToken, attachUser, repayCreditCard);

export default router;