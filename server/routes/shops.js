'use strict';

const express = require('express');
const { run, get, all } = require('../db');
const { requireUser } = require('../lib/auth');
const { bad, notFound, forbidden, text, slugify } = require('../lib/http');
const { LISTING_SELECT, serializeListings, serializeShop } = require('../lib/serialize');

const router = express.Router();

/** Pick a slug derived from `name` that no other shop is using. */
function uniqueSlug(name) {
  const base = slugify(name);
  let candidate = base;
  let n = 2;
  while (get('SELECT 1 AS taken FROM shops WHERE slug = ?', candidate)) {
    candidate = `${base}-${n++}`;
  }
  return candidate;
}

router.get('/', (req, res) => {
  const where = [];
  const params = [];
  if (req.query.q) {
    where.push('(s.name LIKE ? OR s.tagline LIKE ? OR s.description LIKE ?)');
    params.push(`%${req.query.q}%`, `%${req.query.q}%`, `%${req.query.q}%`);
  }
  if (req.query.category) {
    where.push('s.category = ?');
    params.push(req.query.category);
  }
  if (req.query.location) {
    where.push('s.location LIKE ?');
    params.push(`%${req.query.location}%`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 60);

  const rows = all(
    `SELECT s.*,
            (SELECT COUNT(*) FROM listings l WHERE l.shop_id = s.id AND l.status = 'active')
              AS listing_count
       FROM shops s ${clause}
      ORDER BY s.is_verified DESC, listing_count DESC, s.created_at DESC
      LIMIT ?`,
    ...params,
    limit
  );
  res.json({ shops: rows.map((r) => serializeShop(r, { listingCount: r.listing_count })) });
});

router.get('/:slug', (req, res) => {
  const shop = get('SELECT * FROM shops WHERE slug = ?', req.params.slug);
  if (!shop) throw notFound('That shop does not exist.');

  const listings = all(
    `${LISTING_SELECT} WHERE l.shop_id = ? AND l.status = 'active' ORDER BY l.created_at DESC LIMIT 60`,
    shop.id
  );
  const { sold } = get(
    `SELECT COUNT(*) AS sold FROM listings WHERE shop_id = ? AND status = 'sold'`,
    shop.id
  );
  res.json({
    shop: serializeShop(shop, { listingCount: listings.length, soldCount: sold }),
    listings: serializeListings(listings),
  });
});

router.post('/', requireUser, (req, res) => {
  if (get('SELECT 1 AS exists_ FROM shops WHERE owner_id = ?', req.user.id)) {
    throw bad('You already have a shop. Edit it instead.');
  }
  const name = text(req.body.name, 'Shop name', { required: true, min: 2, max: 80 });
  const { lastInsertRowid } = run(
    `INSERT INTO shops (owner_id, name, slug, tagline, description, category, location,
                        phone, whatsapp, website, logo_url, banner_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    req.user.id,
    name,
    uniqueSlug(name),
    text(req.body.tagline, 'Tagline', { max: 140 }) || null,
    text(req.body.description, 'Description', { max: 4000 }) || null,
    text(req.body.category, 'Category', { max: 40 }) || null,
    text(req.body.location, 'Location', { max: 120 }) || req.user.location || null,
    text(req.body.phone, 'Phone', { max: 40 }) || req.user.phone || null,
    text(req.body.whatsapp, 'WhatsApp', { max: 40 }) || null,
    text(req.body.website, 'Website', { max: 200 }) || null,
    text(req.body.logoUrl, 'Logo', { max: 300 }) || null,
    text(req.body.bannerUrl, 'Banner', { max: 300 }) || null
  );

  // Existing listings by this seller now belong to the shop they just opened.
  run('UPDATE listings SET shop_id = ? WHERE seller_id = ? AND shop_id IS NULL',
    lastInsertRowid, req.user.id);

  res.status(201).json({ shop: serializeShop(get('SELECT * FROM shops WHERE id = ?', lastInsertRowid)) });
});

router.patch('/:slug', requireUser, (req, res) => {
  const shop = get('SELECT * FROM shops WHERE slug = ?', req.params.slug);
  if (!shop) throw notFound('That shop does not exist.');
  if (shop.owner_id !== req.user.id) throw forbidden('That shop belongs to someone else.');

  const field = (key, column, max) =>
    key in req.body ? text(req.body[key], key, { max }) || null : shop[column];

  run(
    `UPDATE shops SET name = ?, tagline = ?, description = ?, category = ?, location = ?,
       phone = ?, whatsapp = ?, website = ?, logo_url = ?, banner_url = ?
     WHERE id = ?`,
    'name' in req.body
      ? text(req.body.name, 'Shop name', { required: true, min: 2, max: 80 })
      : shop.name,
    field('tagline', 'tagline', 140),
    field('description', 'description', 4000),
    field('category', 'category', 40),
    field('location', 'location', 120),
    field('phone', 'phone', 40),
    field('whatsapp', 'whatsapp', 40),
    field('website', 'website', 200),
    field('logoUrl', 'logo_url', 300),
    field('bannerUrl', 'banner_url', 300),
    shop.id
  );
  res.json({ shop: serializeShop(get('SELECT * FROM shops WHERE id = ?', shop.id)) });
});

module.exports = router;
