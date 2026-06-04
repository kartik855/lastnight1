import { getTokenFromRequest, verifyToken, cors } from '../lib/auth.js';
import { getActivePlan } from '../lib/db.js';

// Plan-based rate limits (calls per day, enforced loosely here)
const PLAN_LIMITS = {
  free: 15,
  exam_pass: 100,
  smart: 300,
  rank_booster: 800,
  dominator: Infinity
};

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'OPENAI_API_KEY not configured.' });

  try {
    const { messages, max_tokens, temperature } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages array required.' });
    }

    // ── Access control: check JWT + plan ──
    let plan = 'free';
    const token = getTokenFromRequest(req);
    if (token) {
      const decoded = verifyToken(token);
      if (decoded) {
        const sub = await getActivePlan(decoded.sub);
        if (sub) plan = sub.plan;
      }
    }

    // For free users, limit max_tokens to reduce cost abuse
    const maxAllowed = plan === 'free' ? 2048 : 16000;
    const finalMaxTokens = Math.min(max_tokens || 4096, maxAllowed);

    // ── Proxy to OpenAI ──
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages,
        max_tokens: finalMaxTokens,
        temperature: temperature ?? 0.7
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || `OpenAI returned ${response.status}`
      });
    }

    // Attach plan info so frontend knows
    data._plan = plan;
    return res.status(200).json(data);
  } catch (err) {
    console.error('Chat proxy error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}
