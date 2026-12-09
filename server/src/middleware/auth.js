const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is required.',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const tokenHash = hashToken(token);
    const revoked = await query(
      'SELECT 1 FROM revoked_tokens WHERE token_hash = $1 LIMIT 1',
      [tokenHash]
    );

    if (revoked.rows.length > 0) {
      return res.status(401).json({
        success: false,
        message: 'Session has been logged out. Please sign in again.',
      });
    }

    req.user = decoded;
    req.token = token;
    req.tokenExp = decoded.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 86400000);
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

function requireAdminRole(req, res, next) {
  if (!req.user || !['admin', 'editor'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Insufficient permissions for this action.',
    });
  }
  return next();
}

async function optionalAuthenticate(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const tokenHash = hashToken(token);
    const revoked = await query(
      'SELECT 1 FROM revoked_tokens WHERE token_hash = $1 LIMIT 1',
      [tokenHash]
    );
    if (revoked.rows.length === 0) {
      req.user = decoded;
    }
  } catch {
    // Public callers proceed without admin privileges
  }
  return next();
}

module.exports = { authenticateToken, requireAdminRole, optionalAuthenticate, hashToken };
