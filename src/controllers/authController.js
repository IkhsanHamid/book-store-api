import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../config/database.js';
import { jwtConfig } from '../config/jwt.js';
import { AppError, asyncHandler } from '../utils/errorHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  if (role && !['customer', 'admin'].includes(role)) {
    throw new AppError('Invalid role', 400);
  }

  const { data: existingUser } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existingUser) {
    throw new AppError('Email already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const { data: newUser, error } = await supabase
    .from('users')
    .insert({
      email,
      password_hash: hashedPassword,
      role: role || 'customer'
    })
    .select('id, email, role, created_at')
    .single();

  if (error) {
    throw new AppError('Failed to create user', 500);
  }

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: newUser
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .maybeSingle();

  if (error || !user) {
    throw new AppError('Invalid credentials', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    throw new AppError('Invalid credentials', 401);
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );

  if (user.active_session_token) {
    console.log('Previous session invalidated for user:', user.email);
  }

  const { error: updateError } = await supabase
    .from('users')
    .update({ active_session_token: token })
    .eq('id', user.id);

  if (updateError) {
    throw new AppError('Failed to create session', 500);
  }

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role
      }
    }
  });
});

export const logout = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const { error } = await supabase
    .from('users')
    .update({ active_session_token: null })
    .eq('id', userId);

  if (error) {
    throw new AppError('Failed to logout', 500);
  }

  res.json({
    success: true,
    message: 'Logout successful'
  });
});
