import { supabase } from '../config/database.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';

export const checkout = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const { data: cartItems, error: cartError } = await supabase
    .from('carts')
    .select(`
      id,
      quantity,
      book_id,
      books:book_id (
        id,
        title,
        price,
        stock
      )
    `)
    .eq('user_id', userId);

  if (cartError) {
    throw new AppError('Failed to fetch cart', 500);
  }

  if (!cartItems || cartItems.length === 0) {
    throw new AppError('Cart is empty', 400);
  }

  let totalAmount = 0;
  const transactionItems = [];

  for (const item of cartItems) {
    const book = item.books;

    if (book.stock < item.quantity) {
      throw new AppError(`Insufficient stock for book: ${book.title}`, 400);
    }

    totalAmount += book.price * item.quantity;
    transactionItems.push({
      book_id: book.id,
      quantity: item.quantity,
      price_at_purchase: book.price
    });
  }

  const { data: transaction, error: txError } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      total_amount: totalAmount,
      payment_status: 'pending'
    })
    .select()
    .single();

  if (txError) {
    throw new AppError('Failed to create transaction', 500);
  }

  for (const item of transactionItems) {
    const { error: itemError } = await supabase
      .from('transaction_items')
      .insert({
        transaction_id: transaction.id,
        book_id: item.book_id,
        quantity: item.quantity,
        price_at_purchase: item.price_at_purchase
      });

    if (itemError) {
      await supabase.from('transactions').delete().eq('id', transaction.id);
      throw new AppError('Failed to create transaction items', 500);
    }

    const book = cartItems.find(ci => ci.books.id === item.book_id).books;
    const { error: stockError } = await supabase
      .from('books')
      .update({ stock: book.stock - item.quantity })
      .eq('id', item.book_id);

    if (stockError) {
      await supabase.from('transactions').delete().eq('id', transaction.id);
      throw new AppError('Failed to update stock', 500);
    }
  }

  const { error: clearCartError } = await supabase
    .from('carts')
    .delete()
    .eq('user_id', userId);

  if (clearCartError) {
    console.error('Failed to clear cart:', clearCartError);
  }

  res.status(201).json({
    success: true,
    message: 'Checkout successful',
    data: {
      transaction_id: transaction.id,
      total_amount: totalAmount,
      payment_status: 'pending'
    }
  });
});

export const paymentCallback = asyncHandler(async (req, res) => {
  const { transaction_id, status } = req.body;

  if (!transaction_id || !status) {
    throw new AppError('Transaction ID and status are required', 400);
  }

  if (!['success', 'failed', 'pending'].includes(status)) {
    throw new AppError('Invalid payment status', 400);
  }

  const { data: transaction, error: fetchError } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', transaction_id)
    .maybeSingle();

  if (fetchError || !transaction) {
    throw new AppError('Transaction not found', 404);
  }

  const { error: updateError } = await supabase
    .from('transactions')
    .update({
      payment_status: status,
      updated_at: new Date().toISOString()
    })
    .eq('id', transaction_id);

  if (updateError) {
    throw new AppError('Failed to update payment status', 500);
  }

  if (status === 'failed') {
    const { data: transactionItems } = await supabase
      .from('transaction_items')
      .select('book_id, quantity')
      .eq('transaction_id', transaction_id);

    if (transactionItems) {
      for (const item of transactionItems) {
        const { data: book } = await supabase
          .from('books')
          .select('stock')
          .eq('id', item.book_id)
          .single();

        if (book) {
          await supabase
            .from('books')
            .update({ stock: book.stock + item.quantity })
            .eq('id', item.book_id);
        }
      }
    }
  }

  res.json({
    success: true,
    message: 'Payment status updated successfully',
    data: {
      transaction_id,
      payment_status: status
    }
  });
});
