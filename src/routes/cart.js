import express from 'express';
import { getCart, addToCart, removeFromCart } from '../controllers/cartController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.get('/', authenticate, authorize('customer'), rateLimiter, getCart);
router.post('/', authenticate, authorize('customer'), rateLimiter, addToCart);
router.delete('/:id', authenticate, authorize('customer'), rateLimiter, removeFromCart);

export default router;
