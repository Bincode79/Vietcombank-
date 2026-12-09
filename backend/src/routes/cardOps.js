import express from 'express';
import {
  getCardOpsCases,
  getCardOpsCaseById,
  updateCardOpsCase,
  addCardOpsLog,
  getCardOpsStats
} from '../controllers/cardOpsController.js';
import { authenticateToken, attachUser } from '../middleware/auth.js';
import { cardOpsValidators, paginationValidators } from '../middleware/validation.js';

const router = express.Router();

// All routes require staff/admin authentication
router.use(authenticateToken);
router.use(attachUser);

router.get('/', cardOpsValidators.getCases, getCardOpsCases);
router.get('/stats', getCardOpsStats);
router.get('/:id', getCardOpsCaseById);
router.put('/:id', cardOpsValidators.updateCase, updateCardOpsCase);
router.post('/:id/logs', addCardOpsLog);

export default router;