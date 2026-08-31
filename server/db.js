'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'marketplace.db'));

db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  phone         TEXT,
  location      TEXT,
  avatar_url    TEXT,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  slug     TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  icon     TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS shops (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id    INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  slug        TEXT    NOT NULL UNIQUE,
  tagline     TEXT,
  description TEXT,
  category    TEXT REFERENCES categories(slug),
  location    TEXT,
  phone       TEXT,
  whatsapp    TEXT,
  website     TEXT,
  logo_url    TEXT,
  banner_url  TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS listings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  seller_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shop_id       INTEGER REFERENCES shops(id) ON DELETE SET NULL,
  title         TEXT    NOT NULL,
  description   TEXT    NOT NULL DEFAULT '',
  price_cents   INTEGER NOT NULL DEFAULT 0,
  currency      TEXT    NOT NULL DEFAULT 'USD',
  is_negotiable INTEGER NOT NULL DEFAULT 0,
  condition     TEXT    NOT NULL DEFAULT 'used-good',
  category_slug TEXT    NOT NULL REFERENCES categories(slug),
  location      TEXT,
  status        TEXT    NOT NULL DEFAULT 'active',
  featured_until TEXT,
  views         INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS listing_images (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  url        TEXT    NOT NULL,
  position   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS conversations (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id      INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  buyer_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  seller_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  last_message_at TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (listing_id, buyer_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body            TEXT    NOT NULL,
  read_at         TEXT,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ads (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id     INTEGER REFERENCES shops(id) ON DELETE CASCADE,
  listing_id  INTEGER REFERENCES listings(id) ON DELETE CASCADE,
  placement   TEXT    NOT NULL DEFAULT 'home-banner',
  title       TEXT    NOT NULL,
  body        TEXT,
  image_url   TEXT,
  target_url  TEXT,
  starts_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  ends_at     TEXT    NOT NULL,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks      INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_listings_status   ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category_slug);
CREATE INDEX IF NOT EXISTS idx_listings_seller   ON listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_shop     ON listings(shop_id);
CREATE INDEX IF NOT EXISTS idx_images_listing    ON listing_images(listing_id);
CREATE INDEX IF NOT EXISTS idx_messages_convo    ON messages(conversation_id);
`);

const DEFAULT_CATEGORIES = [
  ['electronics', 'Electronics', '💻'],
  ['mobiles', 'Mobiles & Tablets', '📱'],
  ['vehicles', 'Vehicles', '🚗'],
  ['furniture', 'Home & Furniture', '🛋️'],
  ['fashion', 'Fashion & Beauty', '👗'],
  ['books', 'Books & Hobbies', '📚'],
  ['sports', 'Sports & Outdoors', '🚴'],
  ['appliances', 'Appliances', '🔌'],
  ['kids', 'Kids & Baby', '🧸'],
  ['property', 'Property', '🏠'],
  ['services', 'Services', '🛠️'],
  ['other', 'Everything Else', '📦'],
];

const insertCategory = db.prepare(
  'INSERT OR IGNORE INTO categories (slug, name, icon, position) VALUES (?, ?, ?, ?)'
);
DEFAULT_CATEGORIES.forEach(([slug, name, icon], i) => insertCategory.run(slug, name, icon, i));

/** Run a statement and return `{ changes, lastInsertRowid }`. */
const run = (sql, ...params) => db.prepare(sql).run(...params);
/** Fetch a single row, or `undefined`. */
const get = (sql, ...params) => db.prepare(sql).get(...params);
/** Fetch every matching row. */
const all = (sql, ...params) => db.prepare(sql).all(...params);

module.exports = { db, run, get, all, DATA_DIR };
