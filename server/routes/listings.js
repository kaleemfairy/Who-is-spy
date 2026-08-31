'use strict';

const express = require('express');
const { run, get, all } = require('../db');
const { requireUser } = require('../lib/auth');
const { bad, notFound, forbidden, text, priceCents } = require('../lib/http');
const {
  CONDITION_VALUES,
  STATUSES,
  LISTING_SELECT,
  serializeListing,
  serializeListings,
} = require('../lib/serialize');

const router = express.Router();

const SORTS = {
  newest: "l.featured_until IS NOT NULL AND l.featured_until > datetime('now') DESC, l.created_at DESC",
  oldest: 'l.created_at ASC',
  'price-low': 'l.price_cents ASC',
  'price-high': 'l.price_cents DESC',
  popular: 'l.views DESC, l.created_at DESC',
};

/** Replace a listing's images with the supplied ordered list of URLs. */
function replaceImages(listingId, images) {
  if (!Array.isArray(images)) return;
  run('DELETE FROM listing_images WHERE listing_id = ?', listingId);
  images
    .filter((url) => typeof url === 'string' && url.trim())
    .slice(0, 8)
    .forEach((url, position) =>
      run('INSERT INTO listing_images (listing_id, url, position) VALUES (?, ?, ?)',
        listingId, url.trim(), position)
    );
}

function ownedListing(id, user) {
  const listing = get('SELECT * FROM listings WHERE id = ?', id);
  if (!listing) throw notFound('That listing no longer exists.');
  if (listing.seller_id !== user.id) throw forbidden('That listing belongs to someone else.');
  return listing;
}

router.get('/', (req, res) => {
  const { q, category, condition, location, shop, seller, status, featured } = req.query;
  const where = [];
  const params = [];

  where.push('l.status = ?');
  params.push(STATUSES.includes(status) ? status : 'active');

  if (q) {
    where.push('(l.title LIKE ? OR l.description LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  if (category) {
    where.push('l.category_slug = ?');
    params.push(category);
  }
  if (condition) {
    const values = String(condition).split(',').filter((c) => CONDITION_VALUES.includes(c));
    if (values.length) {
      where.push(`l.condition IN (${values.map(() => '?').join(',')})`);
      params.push(...values);
    }
  }
  if (location) {
    where.push('l.location LIKE ?');
    params.push(`%${location}%`);
  }
  if (shop) {
    where.push('s.slug = ?');
    params.push(shop);
  }
  if (seller) {
    where.push('l.seller_id = ?');
    params.push(Number(seller) || 0);
  }
  if (featured === 'true') {
    where.push("l.featured_until IS NOT NULL AND l.featured_until > datetime('now')");
  }
  if (req.query.minPrice) {
    where.push('l.price_cents >= ?');
    params.push(priceCents(req.query.minPrice));
  }
  if (req.query.maxPrice) {
    where.push('l.price_cents <= ?');
    params.push(priceCents(req.query.maxPrice));
  }

  const limit = Math.min(Math.max(Number(req.query.limit) || 24, 1), 60);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const orderBy = SORTS[req.query.sort] || SORTS.newest;
  const clause = `WHERE ${where.join(' AND ')}`;

  const { total } = get(
    `SELECT COUNT(*) AS total FROM listings l LEFT JOIN shops s ON s.id = l.shop_id ${clause}`,
    ...params
  );
  const rows = all(
    `${LISTING_SELECT} ${clause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    ...params,
    limit,
    (page - 1) * limit
  );

  res.json({ listings: serializeListings(rows), total, page, limit, pages: Math.ceil(total / limit) });
});

router.get('/:id', (req, res) => {
  const row = get(`${LISTING_SELECT} WHERE l.id = ?`, req.params.id);
  if (!row) throw notFound('That listing no longer exists.');

  run('UPDATE listings SET views = views + 1 WHERE id = ?', row.id);
  const images = all(
    'SELECT url FROM listing_images WHERE listing_id = ? ORDER BY position, id',
    row.id
  );
  const related = all(
    `${LISTING_SELECT} WHERE l.category_slug = ? AND l.id != ? AND l.status = 'active'
      ORDER BY l.created_at DESC LIMIT 4`,
    row.category_slug,
    row.id
  );
  const isFavorite = req.user
    ? Boolean(get('SELECT 1 AS f FROM favorites WHERE user_id = ? AND listing_id = ?', req.user.id, row.id))
    : false;

  res.json({
    listing: { ...serializeListing({ ...row, views: row.views + 1 }, images), isFavorite },
    related: serializeListings(related),
  });
});

router.post('/', requireUser, (req, res) => {
  const category = text(req.body.category, 'Category', { required: true });
  if (!get('SELECT 1 AS ok FROM categories WHERE slug = ?', category)) {
    throw bad('Pick a category from the list.');
  }
  const condition = CONDITION_VALUES.includes(req.body.condition) ? req.body.condition : 'used-good';
  const status = STATUSES.includes(req.body.status) ? req.body.status : 'active';
  const shop = get('SELECT id FROM shops WHERE owner_id = ?', req.user.id);

  const { lastInsertRowid } = run(
    `INSERT INTO listings
       (seller_id, shop_id, title, description, price_cents, currency, is_negotiable,
        condition, category_slug, location, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    req.user.id,
    shop?.id || null,
    text(req.body.title, 'Title', { required: true, min: 3, max: 120 }),
    text(req.body.description, 'Description', { max: 4000 }),
    priceCents(req.body.price, { required: true }),
    text(req.body.currency, 'Currency', { max: 8 }) || process.env.DEFAULT_CURRENCY || 'USD',
    req.body.isNegotiable ? 1 : 0,
    condition,
    category,
    text(req.body.location, 'Location', { max: 120 }) || req.user.location || null,
    status
  );

  replaceImages(lastInsertRowid, req.body.images);
  const row = get(`${LISTING_SELECT} WHERE l.id = ?`, lastInsertRowid);
  res.status(201).json({ listing: serializeListings([row])[0] });
});

router.patch('/:id', requireUser, (req, res) => {
  const listing = ownedListing(req.params.id, req.user);
  const body = req.body;

  if (body.category && !get('SELECT 1 AS ok FROM categories WHERE slug = ?', body.category)) {
    throw bad('Pick a category from the list.');
  }

  run(
    `UPDATE listings SET title = ?, description = ?, price_cents = ?, currency = ?,
       is_negotiable = ?, condition = ?, category_slug = ?, location = ?, status = ?,
       updated_at = datetime('now')
     WHERE id = ?`,
    'title' in body ? text(body.title, 'Title', { required: true, min: 3, max: 120 }) : listing.title,
    'description' in body ? text(body.description, 'Description', { max: 4000 }) : listing.description,
    'price' in body ? priceCents(body.price, { required: true }) : listing.price_cents,
    'currency' in body ? text(body.currency, 'Currency', { max: 8 }) || listing.currency : listing.currency,
    'isNegotiable' in body ? (body.isNegotiable ? 1 : 0) : listing.is_negotiable,
    CONDITION_VALUES.includes(body.condition) ? body.condition : listing.condition,
    body.category || listing.category_slug,
    'location' in body ? text(body.location, 'Location', { max: 120 }) || null : listing.location,
    STATUSES.includes(body.status) ? body.status : listing.status,
    listing.id
  );

  if ('images' in body) replaceImages(listing.id, body.images);
  const row = get(`${LISTING_SELECT} WHERE l.id = ?`, listing.id);
  res.json({ listing: serializeListings([row])[0] });
});

router.delete('/:id', requireUser, (req, res) => {
  const listing = ownedListing(req.params.id, req.user);
  run('DELETE FROM listings WHERE id = ?', listing.id);
  res.json({ ok: true });
});

/** Promote a listing so it sorts ahead of the rest and shows a "Promoted" badge. */
router.post('/:id/promote', requireUser, (req, res) => {
  const listing = ownedListing(req.params.id, req.user);
  const days = Math.min(Math.max(Number(req.body.days) || 7, 1), 90);
  const from =
    listing.featured_until && listing.featured_until > new Date().toISOString()
      ? listing.featured_until
      : new Date().toISOString();

  run(
    `UPDATE listings SET featured_until = datetime(?, '+' || ? || ' days') WHERE id = ?`,
    from,
    days,
    listing.id
  );
  const row = get(`${LISTING_SELECT} WHERE l.id = ?`, listing.id);
  res.json({ listing: serializeListings([row])[0] });
});

module.exports = router;
