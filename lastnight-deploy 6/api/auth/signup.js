import bcrypt from 'bcryptjs';
import { createUser, getUserByEmail } from '../../lib/db.js';
import { signToken, cors } from '../../lib/auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { name, email, password } = req.body;

    if (!name || name.trim().length < 2) return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Invalid email address.' });
    if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    // Check if user exists
    const existing = await getUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists. Try logging in.' });

    // Hash password + create user
    const hash = await bcrypt.hash(password, 12);
    const user = await createUser(email, name.trim(), hash);

    // Return JWT
    const token = signToken(user.id, user.email);
    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.created_at }
    });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Server error during signup.' });
  }
}
