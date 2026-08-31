'use strict';

const jwt = require('jsonwebtoken');
const { get } = require('../db');

const SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const EXPIRES_IN = '30d';

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('[auth] JWT_SECRET is not set — tokens are signed with the public dev secret.');
}

const signToken = (user) => jwt.sign({ sub: user.id }, SECRET, { expiresIn: EXPIRES_IN });

const publicUser = (user) =>
  user && {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    location: user.location,
    avatarUrl: user.avatar_url,
    createdAt: user.created_at,
  };

/** Attaches `req.user` when a valid bearer token is present. Never rejects. */
function readUser(req, _res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      const { sub } = jwt.verify(token, SECRET);
      req.user = get('SELECT * FROM users WHERE id = ?', sub) || null;
    } catch {
      req.user = null;
    }
  }
  next();
}

/** Rejects the request with 401 unless `readUser` found a signed-in user. */
function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Sign in to continue.' });
  next();
}

module.exports = { signToken, publicUser, readUser, requireUser, SECRET };
