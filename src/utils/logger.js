import { supabase } from '../config/database.js';

export async function logError(errorData) {
  try {
    const { endpoint, method, error_message, stack_trace, request_body, ip_address, user_id } = errorData;

    await supabase
      .from('error_logs')
      .insert({
        user_id: user_id || null,
        endpoint,
        method,
        error_message,
        stack_trace: stack_trace || null,
        request_body: request_body || null,
        ip_address: ip_address || null
      });
  } catch (err) {
    console.error('Failed to log error to database:', err);
  }
}
