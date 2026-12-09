import express from 'express';
import {
  getArticles,
  getArticleBySlug,
  getCategories,
  initNewsData
} from '../controllers/newsController.js';
import { paginationValidators } from '../middleware/validation.js';

const router = express.Router();

// Initialize news data on first load
router.use((req, res, next) => {
  initNewsData().catch(console.error);
  next();
});

// Public routes
router.get('/', paginationValidators, getArticles);
router.get('/categories', getCategories);
router.get('/:slug', getArticleBySlug);

export default router;