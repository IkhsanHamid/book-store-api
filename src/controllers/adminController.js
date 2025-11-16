import { supabase } from '../config/database.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';

export const addBook = asyncHandler(async (req, res) => {
  const { title, author, description, price, stock } = req.body;

  if (!title || !author || !price) {
    throw new AppError('Title, author, and price are required', 400);
  }

  if (price <= 0) {
    throw new AppError('Price must be greater than 0', 400);
  }

  if (stock && stock < 0) {
    throw new AppError('Stock cannot be negative', 400);
  }

  const { data: book, error } = await supabase
    .from('books')
    .insert({
      title,
      author,
      description: description || '',
      price,
      stock: stock || 0
    })
    .select()
    .single();

  if (error) {
    throw new AppError('Failed to add book', 500);
  }

  res.status(201).json({
    success: true,
    message: 'Book added successfully',
    data: book
  });
});

export const updateBookStock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { stock_change } = req.body;

  if (stock_change === undefined || stock_change === null) {
    throw new AppError('stock_change is required', 400);
  }

  const { data: book, error: fetchError } = await supabase
    .from('books')
    .select('stock')
    .eq('id', id)
    .maybeSingle();

  if (fetchError || !book) {
    throw new AppError('Book not found', 404);
  }

  const newStock = book.stock + stock_change;

  if (newStock < 0) {
    throw new AppError('Stock cannot be negative', 400);
  }

  const { data: updatedBook, error: updateError } = await supabase
    .from('books')
    .update({ stock: newStock, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    throw new AppError('Failed to update stock', 500);
  }

  res.json({
    success: true,
    message: 'Stock updated successfully',
    data: updatedBook
  });
});

export const deleteBook = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { data: book, error: fetchError } = await supabase
    .from('books')
    .select('id')
    .eq('id', id)
    .maybeSingle();

  if (fetchError || !book) {
    throw new AppError('Book not found', 404);
  }

  const { error: deleteError } = await supabase
    .from('books')
    .delete()
    .eq('id', id);

  if (deleteError) {
    throw new AppError('Failed to delete book', 500);
  }

  res.json({
    success: true,
    message: 'Book deleted successfully'
  });
});

export const getTransactions = asyncHandler(async (req, res) => {
  const { data: transactions, error } = await supabase
    .from('transactions')
    .select(`
      id,
      total_amount,
      payment_status,
      created_at,
      users:user_id (
        id,
        email
      )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError('Failed to fetch transactions', 500);
  }

  res.json({
    success: true,
    data: transactions
  });
});

export const getSalesReport = asyncHandler(async (req, res) => {
  const { data: books, error: booksError } = await supabase
    .from('books')
    .select('id, title, author, price, stock');

  if (booksError) {
    throw new AppError('Failed to fetch books', 500);
  }

  const { data: transactionItems, error: itemsError } = await supabase
    .from('transaction_items')
    .select(`
      book_id,
      quantity,
      price_at_purchase,
      transactions:transaction_id (
        payment_status
      )
    `);

  if (itemsError) {
    throw new AppError('Failed to fetch transaction items', 500);
  }

  const salesReport = books.map(book => {
    const bookSales = transactionItems.filter(
      item => item.book_id === book.id && item.transactions.payment_status === 'success'
    );

    const totalSold = bookSales.reduce((sum, item) => sum + item.quantity, 0);
    const totalRevenue = bookSales.reduce(
      (sum, item) => sum + (item.quantity * item.price_at_purchase),
      0
    );

    return {
      book_id: book.id,
      title: book.title,
      author: book.author,
      current_price: book.price,
      total_sold: totalSold,
      remaining_stock: book.stock,
      total_revenue: totalRevenue
    };
  });

  res.json({
    success: true,
    data: salesReport
  });
});
