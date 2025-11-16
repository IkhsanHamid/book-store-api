import { supabase } from '../config/database.js';
import { AppError } from '../utils/errorHandler.js';

const RATE_LIMIT_WINDOW = 60 * 1000;
const MAX_REQUESTS = 100;

export async function rateLimiter(req, res, next) {
  try {
    const identifier = req.user?.id || req.ip;
    const endpoint = req.path;
    const now = new Date();
    const windowStart = new Date(now.getTime() - RATE_LIMIT_WINDOW);

    const { data: existingLimit } = await supabase
      .from('rate_limits')
      .select('*')
      .eq('identifier', identifier)
      .eq('endpoint', endpoint)
      .gte('window_start', windowStart.toISOString())
      .maybeSingle();

    if (existingLimit) {
      if (existingLimit.request_count >= MAX_REQUESTS) {
        throw new AppError('Rate limit exceeded. Please try again later.', 429);
      }

      await supabase
        .from('rate_limits')
        .update({ request_count: existingLimit.request_count + 1 })
        .eq('id', existingLimit.id);
    } else {
      await supabase
        .from('rate_limits')
        .insert({
          identifier,
          endpoint,
          request_count: 1,
          window_start: now.toISOString()
        });
    }

    next();
  } catch (error) {
    if (error.statusCode === 429) {
      throw error;
    }
    next();
  }
}
