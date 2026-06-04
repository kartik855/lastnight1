import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';
const JWT_EXPIRES = '30d';

export function signToken(userId, email) {
  return jwt.sign({ sub: userId, email }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

// Extract token from "Bearer xxx" header
export function getTokenFromRequest(req) {
  const auth = req.headers.authorization || req.headers.Authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7);
  return null;
}

// Middleware: verify JWT + return decoded payload or send 401
export function requireAuth(req, res) {
  const token = getTokenFromRequest(req);
  if (!token) { res.status(401).json({ error: 'Authentication required. Please log in.' }); return null; }
  const decoded = verifyToken(token);
  if (!decoded) { res.status(401).json({ error: 'Session expired. Please log in again.' }); return null; }
  return decoded;
}

// CORS headers helper
export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}
