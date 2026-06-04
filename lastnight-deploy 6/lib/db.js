import { createClient } from '@supabase/supabase-js';

let supabase = null;

export function getDB() {
  if (!supabase) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_KEY;
    if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY must be set');
    supabase = createClient(url, key);
  }
  return supabase;
}

// ── User queries ──

export async function createUser(email, name, passwordHash, isGoogle = false) {
  const { data, error } = await getDB()
    .from('users')
    .insert({ email: email.toLowerCase(), name, password_hash: passwordHash, is_google: isGoogle })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getUserByEmail(email) {
  const { data, error } = await getDB()
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase())
    .single();
  if (error && error.code !== 'PGRST116') throw error;  // PGRST116 = not found
  return data || null;
}

export async function getUserById(id) {
  const { data, error } = await getDB()
    .from('users')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

// ── Subscription queries ──

export async function createSubscription(userId, plan, orderId, paymentId, signature, amountPaise) {
  const durations = { exam_pass: 14, smart: 30, rank_booster: 30, dominator: 30 };
  const days = durations[plan] || 30;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await getDB()
    .from('subscriptions')
    .insert({
      user_id: userId,
      plan,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
      amount: amountPaise,
      status: 'active',
      expires_at: expiresAt
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getActivePlan(userId) {
  const { data, error } = await getDB()
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single();
  if (error && error.code !== 'PGRST116') throw error;
  return data || null;
}
