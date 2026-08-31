'use strict';

const { all } = require('../db');

const CONDITIONS = [
  { value: 'new', label: 'Brand new' },
  { value: 'like-new', label: 'Like new' },
  { value: 'used-good', label: 'Used — good' },
  { value: 'used-fair', label: 'Used — fair' },
  { value: 'for-parts', label: 'For parts / repair' },
];

const CONDITION_VALUES = CONDITIONS.map((c) => c.value);
const STATUSES = ['active', 'sold', 'reserved', 'draft'];

const shopSummary = (row) =>
  row.shop_id
    ? {
        id: row.shop_id,
        name: row.shop_name,
        slug: row.shop_slug,
        logoUrl: row.shop_logo_url || null,
        isVerified: Boolean(row.shop_is_verified),
      }
    : null;

/** Turn a joined listing row into the JSON shape the client consumes. */
function serializeListing(row, images = []) {
  const featured = Boolean(row.featured_until && row.featured_until > new Date().toISOString());
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priceCents: row.price_cents,
    price: row.price_cents / 100,
    currency: row.currency,
    isNegotiable: Boolean(row.is_negotiable),
    condition: row.condition,
    conditionLabel: CONDITIONS.find((c) => c.value === row.condition)?.label || row.condition,
    category: row.category_slug,
    categoryName: row.category_name || row.category_slug,
    location: row.location,
    status: row.status,
    isFeatured: featured,
    featuredUntil: row.featured_until,
    views: row.views,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    images: images.map((i) => i.url),
    coverImage: images[0]?.url || null,
    seller: {
      id: row.seller_id,
      name: row.seller_name,
      location: row.seller_location,
      avatarUrl: row.seller_avatar_url || null,
      memberSince: row.seller_created_at,
      phone: row.seller_phone || null,
    },
    shop: shopSummary(row),
  };
}

const LISTING_SELECT = `
  SELECT l.*,
         c.name       AS category_name,
         u.name       AS seller_name,
         u.location   AS seller_location,
         u.avatar_url AS seller_avatar_url,
         u.phone      AS seller_phone,
         u.created_at AS seller_created_at,
         s.name       AS shop_name,
         s.slug       AS shop_slug,
         s.logo_url   AS shop_logo_url,
         s.is_verified AS shop_is_verified
    FROM listings l
    JOIN users u      ON u.id = l.seller_id
    JOIN categories c ON c.slug = l.category_slug
    LEFT JOIN shops s ON s.id = l.shop_id`;

/** Attach images to a batch of listing rows with a single extra query. */
function serializeListings(rows) {
  if (rows.length === 0) return [];
  const placeholders = rows.map(() => '?').join(',');
  const images = all(
    `SELECT listing_id, url FROM listing_images
      WHERE listing_id IN (${placeholders}) ORDER BY position, id`,
    ...rows.map((r) => r.id)
  );
  const byListing = new Map();
  for (const image of images) {
    if (!byListing.has(image.listing_id)) byListing.set(image.listing_id, []);
    byListing.get(image.listing_id).push(image);
  }
  return rows.map((row) => serializeListing(row, byListing.get(row.id) || []));
}

const serializeShop = (row, extra = {}) => ({
  id: row.id,
  ownerId: row.owner_id,
  name: row.name,
  slug: row.slug,
  tagline: row.tagline,
  description: row.description,
  category: row.category,
  location: row.location,
  phone: row.phone,
  whatsapp: row.whatsapp,
  website: row.website,
  logoUrl: row.logo_url,
  bannerUrl: row.banner_url,
  isVerified: Boolean(row.is_verified),
  createdAt: row.created_at,
  ...extra,
});

module.exports = {
  CONDITIONS,
  CONDITION_VALUES,
  STATUSES,
  LISTING_SELECT,
  serializeListing,
  serializeListings,
  serializeShop,
};
