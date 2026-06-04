import bcrypt from 'bcryptjs';
import { getUserByEmail } from '../../lib/db.js';
import { signToken, cors } from '../../lib/auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { email, password } = req.body;

    if (!email) return res.status(400).json({ error: 'Email is required.' });
    if (!password) return res.status(400).json({ error: 'Password is required.' });

    // Find user
    const user = await getUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'No account found with this email.' });

    // Verify password
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Incorrect password.' });

    // Return JWT
    const token = signToken(user.id, user.email);
    return res.status(200).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.created_at }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error during login.' });
  }
}
