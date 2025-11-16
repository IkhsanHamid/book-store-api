import { supabase } from '../config/database.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';

export const getBooks = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';

  let query = supabase
    .from('books')
    .select('*')
    .order('created_at', { ascending: false });

  if (!isAdmin) {
    query = query.gt('stock', 0);
  }

  const { data: books, error } = await query;

  if (error) {
    throw new AppError('Failed to fetch books', 500);
  }

  res.json({
    success: true,
    data: books
  });
});

export const getBookById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isAdmin = req.user.role === 'admin';

  const { data: book, error } = await supabase
    .from('books')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new AppError('Failed to fetch book', 500);
  }

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  if (!isAdmin && book.stock <= 0) {
    throw new AppError('Book not found', 404);
  }

  res.json({
    success: true,
    data: book
  });
});
