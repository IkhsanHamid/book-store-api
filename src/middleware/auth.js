import jwt from 'jsonwebtoken';
import { supabase } from '../config/database.js';
import { jwtConfig } from '../config/jwt.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('No token provided', 401);
  }

  const token = authHeader.substring(7);

  let decoded;
  try {
    decoded = jwt.verify(token, jwtConfig.secret);
  } catch (err) {
    throw new AppError('Invalid or expired token', 401);
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, role, active_session_token')
    .eq('id', decoded.id)
    .maybeSingle();

  if (error || !user) {
    throw new AppError('User not found', 401);
  }

  if (user.active_session_token !== token) {
    throw new AppError('Session expired or logged in from another device', 401);
  }

  req.user = {
    id: user.id,
    email: user.email,
    role: user.role
  };

  next();
});

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    if (!roles.includes(req.user.role)) {
      throw new AppError('Access denied', 403);
    }

    next();
  };
};
