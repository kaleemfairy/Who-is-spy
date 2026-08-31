'use strict';

const express = require('express');
const { run, get, all } = require('../db');
const { requireUser } = require('../lib/auth');
const { bad, notFound, forbidden, text } = require('../lib/http');

const router = express.Router();

const PLACEMENTS = ['home-banner', 'browse-sidebar', 'listing-footer'];

const serializeAd = (row) => ({
  id: row.id,
  shopId: row.shop_id,
  shopName: row.shop_name || null,
  shopSlug: row.shop_slug || null,
  listingId: row.listing_id,
  placement: row.placement,
  title: row.title,
  body: row.body,
  imageUrl: row.image_url,
  targetUrl: row.target_url,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  impressions: row.impressions,
  clicks: row.clicks,
  isActive: row.ends_at > new Date().toISOString(),
});

/** Live ads for a placement. Viewing them counts an impression for the advertiser. */
router.get('/', (req, res) => {
  const placement = PLACEMENTS.includes(req.query.placement) ? req.query.placement : 'home-banner';
  const limit = Math.min(Math.max(Number(req.query.limit) || 3, 1), 10);
  const rows = all(
    `SELECT a.*, s.name AS shop_name, s.slug AS shop_slug
       FROM ads a LEFT JOIN shops s ON s.id = a.shop_id
      WHERE a.placement = ?
        AND a.starts_at <= datetime('now')
        AND a.ends_at    > datetime('now')
      ORDER BY RANDOM() LIMIT ?`,
    placement,
    limit
  );
  rows.forEach((row) => run('UPDATE ads SET impressions = impressions + 1 WHERE id = ?', row.id));
  res.json({ ads: rows.map(serializeAd) });
});

router.get('/mine', requireUser, (req, res) => {
  const shop = get('SELECT * FROM shops WHERE owner_id = ?', req.user.id);
  if (!shop) return res.json({ ads: [] });
  const rows = all(
    `SELECT a.*, s.name AS shop_name, s.slug AS shop_slug
       FROM ads a JOIN shops s ON s.id = a.shop_id
      WHERE a.shop_id = ? ORDER BY a.created_at DESC`,
    shop.id
  );
  res.json({ ads: rows.map(serializeAd) });
});

router.post('/', requireUser, (req, res) => {
  const shop = get('SELECT * FROM shops WHERE owner_id = ?', req.user.id);
  if (!shop) throw bad('Open a shop before running a campaign.');

  const placement = PLACEMENTS.includes(req.body.placement) ? req.body.placement : 'home-banner';
  const days = Math.min(Math.max(Number(req.body.days) || 7, 1), 90);

  if (req.body.listingId) {
    const listing = get('SELECT * FROM listings WHERE id = ?', req.body.listingId);
    if (!listing || listing.seller_id !== req.user.id) {
      throw bad('Promote one of your own listings.');
    }
  }

  const { lastInsertRowid } = run(
    `INSERT INTO ads (shop_id, listing_id, placement, title, body, image_url, target_url, ends_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', '+' || ? || ' days'))`,
    shop.id,
    req.body.listingId || null,
    placement,
    text(req.body.title, 'Title', { required: true, max: 80 }),
    text(req.body.body, 'Body', { max: 240 }) || null,
    text(req.body.imageUrl, 'Image', { max: 300 }) || shop.banner_url || null,
    text(req.body.targetUrl, 'Link', { max: 300 }) || null,
    days
  );

  const row = get(
    `SELECT a.*, s.name AS shop_name, s.slug AS shop_slug
       FROM ads a JOIN shops s ON s.id = a.shop_id WHERE a.id = ?`,
    lastInsertRowid
  );
  res.status(201).json({ ad: serializeAd(row) });
});

router.post('/:id/click', (req, res) => {
  const ad = get('SELECT * FROM ads WHERE id = ?', req.params.id);
  if (!ad) throw notFound('That campaign no longer exists.');
  run('UPDATE ads SET clicks = clicks + 1 WHERE id = ?', ad.id);
  res.json({ ok: true });
});

router.delete('/:id', requireUser, (req, res) => {
  const ad = get(
    'SELECT a.*, s.owner_id FROM ads a JOIN shops s ON s.id = a.shop_id WHERE a.id = ?',
    req.params.id
  );
  if (!ad) throw notFound('That campaign no longer exists.');
  if (ad.owner_id !== req.user.id) throw forbidden('That campaign belongs to someone else.');
  run('DELETE FROM ads WHERE id = ?', ad.id);
  res.json({ ok: true });
});

module.exports = { router, PLACEMENTS };
