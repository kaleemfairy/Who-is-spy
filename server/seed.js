'use strict';

/**
 * Fills the database with demo members, shops, listings and campaigns so the app
 * has something to show on a fresh checkout. Run with `npm run seed`, or call
 * seedDatabase() — the demo deployment does that on boot when the database is
 * empty (see DEMO_SEED in index.js).
 */

const bcrypt = require('bcryptjs');
const { db, run, get } = require('./db');

const DEMO_PASSWORD = 'password123';

const USERS = [
  { name: 'Amina Yusuf', email: 'amina@example.com', location: 'Nairobi', phone: '+254700111222' },
  { name: 'Daniel Okoro', email: 'daniel@example.com', location: 'Lagos', phone: '+2348030001122' },
  { name: 'Priya Sharma', email: 'priya@example.com', location: 'Mumbai', phone: '+919820011223' },
  { name: 'Tom Baker', email: 'tom@example.com', location: 'Manchester', phone: '+447700900123' },
];

const SHOPS = [
  {
    owner: 'amina@example.com',
    name: 'Nairobi Tech Resale',
    tagline: 'Refurbished laptops and phones, 6-month warranty',
    description:
      'We buy, refurbish and resell laptops, phones and accessories. Every device is tested, '
      + 'cleaned and covered by a six-month workshop warranty. Walk-ins welcome on Kimathi Street.',
    category: 'electronics',
    location: 'Nairobi',
    phone: '+254700111222',
    whatsapp: '+254700111222',
    website: 'https://example.com/nairobi-tech',
    verified: true,
  },
  {
    owner: 'tom@example.com',
    name: "Baker's Second Life Furniture",
    tagline: 'Restored mid-century furniture from house clearances',
    description:
      'A two-person workshop restoring solid-wood furniture rescued from house clearances across '
      + 'the North West. Delivery within 30 miles of Manchester.',
    category: 'furniture',
    location: 'Manchester',
    phone: '+447700900123',
    verified: false,
  },
];

const LISTINGS = [
  ['amina@example.com', 'MacBook Air M1 2020 — 256GB', 'electronics', 640, 'like-new',
    'Battery at 94% after 118 cycles. Comes with original charger and a hard case. Tested and wiped, ready to sign in.', 'Nairobi', true],
  ['amina@example.com', 'iPhone 12 128GB, unlocked', 'mobiles', 310, 'used-good',
    'Screen protector on since day one, no cracks. Small scuff on the bottom-left corner. Includes cable.', 'Nairobi', true],
  ['amina@example.com', 'Dell UltraSharp 27" 1440p monitor', 'electronics', 155, 'used-good',
    'Sharp panel, no dead pixels. Stand adjusts for height and pivot. HDMI and DisplayPort cables included.', 'Nairobi', false],
  ['tom@example.com', 'Restored teak sideboard, 1960s', 'furniture', 420, 'used-good',
    'Stripped, repaired and re-oiled by hand. One drawer runner replaced. 152cm wide, 45cm deep.', 'Manchester', true],
  ['tom@example.com', 'Pair of Ercol dining chairs', 'furniture', 180, 'used-fair',
    'Honest wear on the arms, joints all tight. Sold as a pair. Cushions not included.', 'Manchester', false],
  ['daniel@example.com', 'Toyota Corolla 2012, 148k km', 'vehicles', 6400, 'used-good',
    'Second owner, full service history, new tyres in March. Registration and papers clean.', 'Lagos', true],
  ['daniel@example.com', 'Canon EOS 200D + 18-55mm kit lens', 'electronics', 285, 'used-good',
    'Shutter count around 9,000. Body, lens, two batteries, charger and a 32GB card.', 'Lagos', false],
  ['priya@example.com', 'Hero Sprint mountain bike, 21-speed', 'sports', 95, 'used-fair',
    'Serviced last month, new brake pads and chain. Frame has a few scratches from storage.', 'Mumbai', false],
  ['priya@example.com', 'Bundle: 30 English paperbacks', 'books', 40, 'used-good',
    'Mixed fiction — thrillers, literary, a few classics. All readable, some spine creasing.', 'Mumbai', false],
  ['priya@example.com', 'LG 6.5kg front-load washing machine', 'appliances', 175, 'used-good',
    'Four years old, works perfectly. Selling because we moved to a bigger unit. Buyer collects.', 'Mumbai', true],
  ['tom@example.com', 'Graco travel cot with mattress', 'kids', 35, 'like-new',
    'Used for about ten nights while family visited. Folds into the carry bag, all parts present.', 'Manchester', false],
  ['daniel@example.com', 'Office desk, 140cm, cable tray', 'furniture', 70, 'used-good',
    'Sturdy melamine top on a steel frame. Two small chips on the rear edge, not visible in use.', 'Lagos', false],
];

/** Wipes every table and refills it with the demo content. Returns a summary. */
function seedDatabase() {
  db.exec('DELETE FROM ads; DELETE FROM messages; DELETE FROM conversations; DELETE FROM favorites;');
  db.exec('DELETE FROM listing_images; DELETE FROM listings; DELETE FROM shops; DELETE FROM users;');
  // Restart the id counters so a fresh seed always produces the same ids.
  db.exec(
    "DELETE FROM sqlite_sequence WHERE name IN "
    + "('users','shops','listings','listing_images','conversations','messages','ads')"
  );

  const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
  const userIds = new Map();
  for (const u of USERS) {
    const { lastInsertRowid } = run(
      'INSERT INTO users (name, email, password_hash, phone, location) VALUES (?, ?, ?, ?, ?)',
      u.name, u.email, hash, u.phone, u.location
    );
    userIds.set(u.email, lastInsertRowid);
  }

  const shopIds = new Map();
  for (const s of SHOPS) {
    const slug = s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const { lastInsertRowid } = run(
      `INSERT INTO shops (owner_id, name, slug, tagline, description, category, location,
                          phone, whatsapp, website, is_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      userIds.get(s.owner), s.name, slug, s.tagline, s.description, s.category, s.location,
      s.phone, s.whatsapp || null, s.website || null, s.verified ? 1 : 0
    );
    shopIds.set(s.owner, lastInsertRowid);
  }

  let featured = 0;
  for (const [email, title, category, price, condition, description, location, promote] of LISTINGS) {
    const { lastInsertRowid } = run(
      `INSERT INTO listings (seller_id, shop_id, title, description, price_cents, currency,
                             is_negotiable, condition, category_slug, location, status, views,
                             featured_until)
       VALUES (?, ?, ?, ?, ?, 'USD', ?, ?, ?, ?, 'active', ?,
               CASE WHEN ? = 1 THEN datetime('now', '+14 days') ELSE NULL END)`,
      userIds.get(email), shopIds.get(email) || null, title, description, price * 100,
      Math.random() < 0.5 ? 1 : 0, condition, category, location,
      Math.floor(Math.random() * 240), promote ? 1 : 0
    );
    if (promote) featured++;
    run(
      'INSERT INTO listing_images (listing_id, url, position) VALUES (?, ?, 0)',
      lastInsertRowid, `/placeholder/${category}`
    );
  }

  run(
    `INSERT INTO ads (shop_id, placement, title, body, target_url, ends_at)
     VALUES (?, 'home-banner', ?, ?, ?, datetime('now', '+30 days'))`,
    shopIds.get('amina@example.com'),
    'Refurbished laptops from $180',
    'Six-month warranty on every device. Free delivery inside Nairobi.',
    '/shops/nairobi-tech-resale'
  );
  run(
    `INSERT INTO ads (shop_id, placement, title, body, target_url, ends_at)
     VALUES (?, 'browse-sidebar', ?, ?, ?, datetime('now', '+30 days'))`,
    shopIds.get('tom@example.com'),
    'Restored furniture, delivered',
    'Mid-century pieces brought back to life in our Manchester workshop.',
    '/shops/bakers-second-life-furniture'
  );

  // A conversation so the inbox is not empty for the demo account.
  const firstListing = get('SELECT * FROM listings ORDER BY id LIMIT 1');
  const buyer = userIds.get('priya@example.com');
  const { lastInsertRowid: convoId } = run(
    'INSERT INTO conversations (listing_id, buyer_id, seller_id) VALUES (?, ?, ?)',
    firstListing.id, buyer, firstListing.seller_id
  );
  run(
    'INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
    convoId, buyer, 'Hi! Is the MacBook still available, and would you take $600?'
  );
  run(
    'INSERT INTO messages (conversation_id, sender_id, body) VALUES (?, ?, ?)',
    convoId, firstListing.seller_id, 'It is available. I can do $620 if you collect this week.'
  );

  return {
    users: USERS.length,
    shops: SHOPS.length,
    listings: LISTINGS.length,
    featured,
    ads: 2,
    password: DEMO_PASSWORD,
  };
}

/** True when nothing has been seeded yet — used to seed a fresh demo instance. */
const isEmpty = () => get('SELECT COUNT(*) AS n FROM users').n === 0;

module.exports = { seedDatabase, isEmpty, DEMO_PASSWORD };

if (require.main === module) {
  const summary = seedDatabase();
  console.log(
    `Seeded ${summary.users} members, ${summary.shops} shops, ${summary.listings} listings `
    + `(${summary.featured} promoted), ${summary.ads} campaigns.\n`
    + `Sign in with any demo email, password: ${summary.password}`
  );
}
