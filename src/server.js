import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import bookRoutes from './routes/books.js';
import cartRoutes from './routes/cart.js';
import checkoutRoutes from './routes/checkout.js';
import adminRoutes from './routes/admin.js';
import { errorHandler } from './utils/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Bookstore API',
    version: '1.0.0',
    endpoints: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout'
      },
      books: {
        list: 'GET /api/books',
        detail: 'GET /api/books/:id'
      },
      cart: {
        get: 'GET /api/cart',
        add: 'POST /api/cart',
        remove: 'DELETE /api/cart/:id'
      },
      checkout: {
        checkout: 'POST /api/checkout',
        callback: 'POST /api/checkout/payment-callback'
      },
      admin: {
        addBook: 'POST /api/admin/books',
        updateStock: 'PATCH /api/admin/books/:id/stock',
        deleteBook: 'DELETE /api/admin/books/:id',
        transactions: 'GET /api/admin/transactions',
        salesReport: 'GET /api/admin/sales-report'
      }
    }
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export default app;
