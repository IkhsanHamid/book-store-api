import express from 'express';
import {
  addBook,
  updateBookStock,
  deleteBook,
  getTransactions,
  getSalesReport
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/books', authenticate, authorize('admin'), rateLimiter, addBook);
router.patch('/books/:id/stock', authenticate, authorize('admin'), rateLimiter, updateBookStock);
router.delete('/books/:id', authenticate, authorize('admin'), rateLimiter, deleteBook);
router.get('/transactions', authenticate, authorize('admin'), rateLimiter, getTransactions);
router.get('/sales-report', authenticate, authorize('admin'), rateLimiter, getSalesReport);

export default router;
