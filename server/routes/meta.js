'use strict';

const express = require('express');
const { get, all } = require('../db');
const { LISTING_SELECT, serializeListings, CONDITIONS } = require('../lib/serialize');

const router = express.Router();

router.get('/categories', (_req, res) => {
  const rows = all(
    `SELECT c.*,
            (SELECT COUNT(*) FROM listings l
              WHERE l.category_slug = c.slug AND l.status = 'active') AS listing_count
       FROM categories c ORDER BY c.position`
  );
  res.json({
    categories: rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      icon: r.icon,
      listingCount: r.listing_count,
    })),
    conditions: CONDITIONS,
  });
});

/** Everything the home page needs in one round trip. */
router.get('/home', (_req, res) => {
  const featured = all(
    `${LISTING_SELECT}
      WHERE l.status = 'active' AND l.featured_until IS NOT NULL
        AND l.featured_until > datetime('now')
      ORDER BY l.created_at DESC LIMIT 4`
  );
  const latest = all(
    `${LISTING_SELECT} WHERE l.status = 'active' ORDER BY l.created_at DESC LIMIT 12`
  );
  const shops = all(
    `SELECT s.*,
            (SELECT COUNT(*) FROM listings l WHERE l.shop_id = s.id AND l.status = 'active')
              AS listing_count
       FROM shops s ORDER BY s.is_verified DESC, listing_count DESC LIMIT 6`
  );
  const stats = {
    listings: get(`SELECT COUNT(*) AS n FROM listings WHERE status = 'active'`).n,
    shops: get('SELECT COUNT(*) AS n FROM shops').n,
    members: get('SELECT COUNT(*) AS n FROM users').n,
    sold: get(`SELECT COUNT(*) AS n FROM listings WHERE status = 'sold'`).n,
  };

  res.json({
    featured: serializeListings(featured),
    latest: serializeListings(latest),
    shops: shops.map((s) => ({
      id: s.id,
      name: s.name,
      slug: s.slug,
      tagline: s.tagline,
      location: s.location,
      logoUrl: s.logo_url,
      bannerUrl: s.banner_url,
      isVerified: Boolean(s.is_verified),
      listingCount: s.listing_count,
    })),
    stats,
  });
});

module.exports = router;
