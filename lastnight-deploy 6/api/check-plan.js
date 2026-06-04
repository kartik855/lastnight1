import { requireAuth, cors } from '../lib/auth.js';
import { getActivePlan } from '../lib/db.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const auth = requireAuth(req, res);
  if (!auth) return;

  try {
    const subscription = await getActivePlan(auth.sub);

    if (!subscription) {
      return res.status(200).json({ plan: 'free', subscription: null });
    }

    return res.status(200).json({
      plan: subscription.plan,
      subscription: {
        id: subscription.id,
        plan: subscription.plan,
        status: subscription.status,
        startsAt: subscription.starts_at,
        expiresAt: subscription.expires_at
      }
    });
  } catch (err) {
    console.error('Check plan error:', err);
    return res.status(500).json({ error: 'Failed to check plan.' });
  }
}
