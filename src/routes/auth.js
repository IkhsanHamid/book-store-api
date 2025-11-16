import express from 'express';
import { register, login, logout } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/register', rateLimiter, register);
router.post('/login', rateLimiter, login);
router.post('/logout', authenticate, rateLimiter, logout);

export default router;
