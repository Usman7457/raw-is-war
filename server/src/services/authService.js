const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');
const { hashToken } = require('../middleware/auth');

async function loginAdmin(emailOrUsername, password) {
  const normalized = String(emailOrUsername).trim().toLowerCase();

  const { rows } = await query(
    `SELECT id, username, email, password_hash, role, created_at
     FROM users
     WHERE LOWER(email) = $1 OR LOWER(username) = $1
     LIMIT 1`,
    [normalized]
  );

  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    return null;
  }

  const token = jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  };
}

async function logoutAdmin(token, expiresAt) {
  if (!token) return;
  const tokenHash = hashToken(token);
  await query(
    `INSERT INTO revoked_tokens (token_hash, expires_at)
     VALUES ($1, $2)
     ON CONFLICT (token_hash) DO NOTHING`,
    [tokenHash, expiresAt || new Date(Date.now() + 7 * 86400000)]
  );
  // Prune already-expired tokens opportunistically
  await query('DELETE FROM revoked_tokens WHERE expires_at < NOW()').catch(() => {});
}

async function getAdminProfile(userId) {
  const { rows } = await query(
    'SELECT id, username, email, role, created_at FROM users WHERE id = $1 LIMIT 1',
    [userId]
  );
  return rows[0] || null;
}

module.exports = { loginAdmin, logoutAdmin, getAdminProfile };
