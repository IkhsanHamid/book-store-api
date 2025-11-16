# Bookstore API Documentation

## Overview
A complete Express.js REST API for a bookstore with authentication, authorization, shopping cart, checkout, and admin management features.

## Base URL
```
http://localhost:3000
```

## Features Implemented

### ✅ Authentication & Authorization
- User registration with email and password
- Secure password hashing with bcrypt
- JWT-based authentication with 1-hour token expiration
- Single device session management (login on new device logs out previous session)
- Role-based access control (customer and admin roles)

### ✅ Security Features
- Rate limiting on all endpoints (100 requests per minute per user/IP)
- Comprehensive error handling and logging
- All errors logged to database for audit
- Helmet.js for security headers
- CORS enabled

### ✅ Customer Features
- View books with available stock
- View book details
- Add books to cart (with stock validation)
- Remove books from cart
- Checkout with automatic stock reduction
- Payment callback system for status updates

### ✅ Admin Features
- View all books (including out of stock)
- Add new books
- Update book stock (add/reduce)
- Delete books from catalog
- View all transactions with payment status
- Generate sales reports per book

### ✅ Race Condition Handling
- Stock validation before cart addition
- Transactional checkout process
- Stock rollback on failed payments

---

## Authentication Endpoints

### 1. Register User
**POST** `/api/auth/register`

Creates a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "role": "customer"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "customer",
    "created_at": "2024-11-16T10:00:00Z"
  }
}
```

---

### 2. Login
**POST** `/api/auth/login`

Authenticate and receive access token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "role": "customer"
    }
  }
}
```

---

### 3. Logout
**POST** `/api/auth/logout`

Invalidate current session.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

## Book Endpoints

### 4. Get All Books
**GET** `/api/books`

Returns books based on user role:
- Customers: Only books with stock > 0
- Admins: All books

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "description": "A classic novel...",
      "price": 15.99,
      "stock": 25,
      "created_at": "2024-11-16T10:00:00Z",
      "updated_at": "2024-11-16T10:00:00Z"
    }
  ]
}
```

---

### 5. Get Book by ID
**GET** `/api/books/:id`

Get detailed information about a specific book.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "title": "The Great Gatsby",
    "author": "F. Scott Fitzgerald",
    "description": "A classic novel...",
    "price": 15.99,
    "stock": 25,
    "created_at": "2024-11-16T10:00:00Z",
    "updated_at": "2024-11-16T10:00:00Z"
  }
}
```

---

## Cart Endpoints (Customer Only)

### 6. Get Cart
**GET** `/api/cart`

Retrieve current user's cart items.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "quantity": 2,
      "created_at": "2024-11-16T10:00:00Z",
      "books": {
        "id": "uuid",
        "title": "The Great Gatsby",
        "author": "F. Scott Fitzgerald",
        "price": 15.99,
        "stock": 25
      }
    }
  ]
}
```

---

### 7. Add to Cart
**POST** `/api/cart`

Add a book to cart or update quantity if already exists.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "book_id": "uuid",
  "quantity": 2
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Book added to cart successfully",
  "data": {
    "id": "uuid",
    "user_id": "uuid",
    "book_id": "uuid",
    "quantity": 2,
    "created_at": "2024-11-16T10:00:00Z",
    "updated_at": "2024-11-16T10:00:00Z"
  }
}
```

---

### 8. Remove from Cart
**DELETE** `/api/cart/:id`

Remove an item from cart.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Item removed from cart successfully"
}
```

---

## Checkout Endpoints

### 9. Checkout
**POST** `/api/checkout`

Process cart checkout and create transaction.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Checkout successful",
  "data": {
    "transaction_id": "uuid",
    "total_amount": 31.98,
    "payment_status": "pending"
  }
}
```

**Notes:**
- Validates stock availability for all items
- Creates transaction with status 'pending'
- Reduces book stock
- Clears user's cart

---

### 10. Payment Callback
**POST** `/api/checkout/payment-callback`

Update transaction payment status (webhook endpoint).

**Request Body:**
```json
{
  "transaction_id": "uuid",
  "status": "success"
}
```

**Valid statuses:** `success`, `failed`, `pending`

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Payment status updated successfully",
  "data": {
    "transaction_id": "uuid",
    "payment_status": "success"
  }
}
```

**Notes:**
- If status is 'failed', stock is restored
- No authentication required (webhook endpoint)

---

## Admin Endpoints

### 11. Add Book
**POST** `/api/admin/books`

Add a new book to the catalog.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "title": "1984",
  "author": "George Orwell",
  "description": "Dystopian novel",
  "price": 12.99,
  "stock": 50
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Book added successfully",
  "data": {
    "id": "uuid",
    "title": "1984",
    "author": "George Orwell",
    "description": "Dystopian novel",
    "price": 12.99,
    "stock": 50,
    "created_at": "2024-11-16T10:00:00Z",
    "updated_at": "2024-11-16T10:00:00Z"
  }
}
```

---

### 12. Update Book Stock
**PATCH** `/api/admin/books/:id/stock`

Add or reduce book stock.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "stock_change": 10
}
```

**Notes:**
- Use positive numbers to add stock
- Use negative numbers to reduce stock
- Final stock cannot be negative

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Stock updated successfully",
  "data": {
    "id": "uuid",
    "title": "1984",
    "stock": 60,
    "updated_at": "2024-11-16T10:00:00Z"
  }
}
```

---

### 13. Delete Book
**DELETE** `/api/admin/books/:id`

Remove a book from the catalog.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Book deleted successfully"
}
```

---

### 14. Get All Transactions
**GET** `/api/admin/transactions`

View all transactions with user information.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "total_amount": 31.98,
      "payment_status": "success",
      "created_at": "2024-11-16T10:00:00Z",
      "users": {
        "id": "uuid",
        "email": "customer@example.com"
      }
    }
  ]
}
```

---

### 15. Get Sales Report
**GET** `/api/admin/sales-report`

Generate comprehensive sales report for all books.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": [
    {
      "book_id": "uuid",
      "title": "The Great Gatsby",
      "author": "F. Scott Fitzgerald",
      "current_price": 15.99,
      "total_sold": 45,
      "remaining_stock": 25,
      "total_revenue": 719.55
    }
  ]
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message"
}
```

### Common Error Codes:
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid/expired token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (duplicate email, etc.)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error

---

## Technical Implementation Details

### Database Tables:
- `users` - User accounts with credentials and roles
- `books` - Book catalog with pricing and stock
- `carts` - Shopping cart items
- `transactions` - Purchase transactions
- `transaction_items` - Items within each transaction
- `error_logs` - System error logs for audit
- `rate_limits` - Rate limiting tracking

### Security:
- Passwords hashed with bcrypt (10 rounds)
- JWT tokens with 1-hour expiration
- Single device session enforcement
- Row Level Security (RLS) on all tables
- Rate limiting: 100 requests/minute per endpoint
- All errors logged to database with full context

### Race Condition Prevention:
- Stock validation before cart addition
- Atomic transaction creation with stock updates
- Stock rollback on payment failure
- Database constraints ensure data integrity

---

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables in `.env`

3. Start the server:
```bash
npm start
```

4. For development with auto-reload:
```bash
npm run dev
```

5. Create an admin user via register endpoint with `"role": "admin"`

---

## Testing Flow

### Customer Flow:
1. Register as customer
2. Login and receive token
3. View available books
4. Add books to cart
5. Checkout
6. Simulate payment callback

### Admin Flow:
1. Register as admin
2. Login and receive token
3. Add new books
4. Update stock levels
5. View transactions
6. Generate sales report

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- All prices are numeric/decimal values
- Stock quantities are integers
- UUIDs are used for all IDs
- Rate limiting applies to all endpoints
- Authentication required for all endpoints except register, login, and payment callback
