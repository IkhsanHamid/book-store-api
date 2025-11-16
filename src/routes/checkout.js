import express from 'express';
import { checkout, paymentCallback } from '../controllers/checkoutController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/', authenticate, authorize('customer'), rateLimiter, checkout);
router.post('/payment-callback', rateLimiter, paymentCallback);

export default router;
