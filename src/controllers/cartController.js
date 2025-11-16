import { supabase } from '../config/database.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';

export const getCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const { data: cartItems, error } = await supabase
    .from('carts')
    .select(`
      id,
      quantity,
      created_at,
      books:book_id (
        id,
        title,
        author,
        price,
        stock
      )
    `)
    .eq('user_id', userId);

  if (error) {
    throw new AppError('Failed to fetch cart', 500);
  }

  res.json({
    success: true,
    data: cartItems
  });
});

export const addToCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { book_id, quantity } = req.body;

  if (!book_id || !quantity || quantity <= 0) {
    throw new AppError('Invalid book_id or quantity', 400);
  }

  const { data: book, error: bookError } = await supabase
    .from('books')
    .select('stock')
    .eq('id', book_id)
    .maybeSingle();

  if (bookError || !book) {
    throw new AppError('Book not found', 404);
  }

  if (book.stock < quantity) {
    throw new AppError('Insufficient stock', 400);
  }

  const { data: existingCart } = await supabase
    .from('carts')
    .select('*')
    .eq('user_id', userId)
    .eq('book_id', book_id)
    .maybeSingle();

  if (existingCart) {
    const newQuantity = existingCart.quantity + quantity;

    if (book.stock < newQuantity) {
      throw new AppError('Insufficient stock', 400);
    }

    const { data: updatedCart, error: updateError } = await supabase
      .from('carts')
      .update({ quantity: newQuantity, updated_at: new Date().toISOString() })
      .eq('id', existingCart.id)
      .select()
      .single();

    if (updateError) {
      throw new AppError('Failed to update cart', 500);
    }

    return res.json({
      success: true,
      message: 'Cart updated successfully',
      data: updatedCart
    });
  }

  const { data: newCart, error: insertError } = await supabase
    .from('carts')
    .insert({
      user_id: userId,
      book_id,
      quantity
    })
    .select()
    .single();

  if (insertError) {
    throw new AppError('Failed to add to cart', 500);
  }

  res.status(201).json({
    success: true,
    message: 'Book added to cart successfully',
    data: newCart
  });
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;

  const { data: cartItem, error: fetchError } = await supabase
    .from('carts')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchError || !cartItem) {
    throw new AppError('Cart item not found', 404);
  }

  const { error: deleteError } = await supabase
    .from('carts')
    .delete()
    .eq('id', id);

  if (deleteError) {
    throw new AppError('Failed to remove from cart', 500);
  }

  res.json({
    success: true,
    message: 'Item removed from cart successfully'
  });
});
