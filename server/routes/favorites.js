'use strict';

const express = require('express');
const { run, get, all } = require('../db');
const { requireUser } = require('../lib/auth');
const { notFound } = require('../lib/http');
const { LISTING_SELECT, serializeListings } = require('../lib/serialize');

const router = express.Router();
router.use(requireUser);

router.get('/', (req, res) => {
  const rows = all(
    `${LISTING_SELECT}
       JOIN favorites f ON f.listing_id = l.id AND f.user_id = ?
      ORDER BY f.created_at DESC`,
    req.user.id
  );
  res.json({ listings: serializeListings(rows) });
});

router.post('/:listingId', (req, res) => {
  if (!get('SELECT 1 AS ok FROM listings WHERE id = ?', req.params.listingId)) {
    throw notFound('That listing no longer exists.');
  }
  run(
    'INSERT OR IGNORE INTO favorites (user_id, listing_id) VALUES (?, ?)',
    req.user.id,
    req.params.listingId
  );
  res.json({ isFavorite: true });
});

router.delete('/:listingId', (req, res) => {
  run('DELETE FROM favorites WHERE user_id = ? AND listing_id = ?', req.user.id, req.params.listingId);
  res.json({ isFavorite: false });
});

module.exports = router;
