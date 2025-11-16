import express from 'express';
import { getBooks, getBookById } from '../controllers/bookController.js';
import { authenticate } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.get('/', authenticate, rateLimiter, getBooks);
router.get('/:id', authenticate, rateLimiter, getBookById);

export default router;
