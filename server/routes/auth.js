'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { run, get } = require('../db');
const { signToken, publicUser, requireUser } = require('../lib/auth');
const { bad, text } = require('../lib/http');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', (req, res) => {
  const name = text(req.body.name, 'Name', { required: true, max: 80, min: 2 });
  const email = text(req.body.email, 'Email', { required: true, max: 160 }).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!EMAIL_RE.test(email)) throw bad('Enter a valid email address.');
  if (password.length < 8) throw bad('Password must be at least 8 characters.');
  if (get('SELECT id FROM users WHERE email = ?', email)) {
    throw bad('An account already exists for that email.');
  }

  const { lastInsertRowid } = run(
    'INSERT INTO users (name, email, password_hash, phone, location) VALUES (?, ?, ?, ?, ?)',
    name,
    email,
    bcrypt.hashSync(password, 10),
    text(req.body.phone, 'Phone', { max: 40 }) || null,
    text(req.body.location, 'Location', { max: 120 }) || null
  );

  const user = get('SELECT * FROM users WHERE id = ?', lastInsertRowid);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const email = text(req.body.email, 'Email', { required: true }).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = get('SELECT * FROM users WHERE email = ?', email);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    throw bad('Email or password is incorrect.');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', requireUser, (req, res) => {
  const shop = get('SELECT slug FROM shops WHERE owner_id = ?', req.user.id);
  res.json({ user: publicUser(req.user), shopSlug: shop?.slug || null });
});

router.patch('/me', requireUser, (req, res) => {
  const current = req.user;
  run(
    'UPDATE users SET name = ?, phone = ?, location = ?, avatar_url = ? WHERE id = ?',
    text(req.body.name, 'Name', { max: 80, min: 2 }) || current.name,
    'phone' in req.body ? text(req.body.phone, 'Phone', { max: 40 }) || null : current.phone,
    'location' in req.body
      ? text(req.body.location, 'Location', { max: 120 }) || null
      : current.location,
    'avatarUrl' in req.body
      ? text(req.body.avatarUrl, 'Avatar', { max: 300 }) || null
      : current.avatar_url,
    current.id
  );
  res.json({ user: publicUser(get('SELECT * FROM users WHERE id = ?', current.id)) });
});

module.exports = router;
