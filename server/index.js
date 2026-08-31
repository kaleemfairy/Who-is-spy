'use strict';

const path = require('node:path');
const express = require('express');
const cors = require('cors');

const { readUser } = require('./lib/auth');
const { HttpError } = require('./lib/http');
const uploads = require('./routes/uploads');
const ads = require('./routes/ads');
const { seedDatabase, isEmpty, DEMO_PASSWORD } = require('./seed');

const app = express();
const PORT = process.env.PORT || 4000;

// Demo mode: the host has no persistent disk, so the database starts empty on
// every boot. Refill it with the sample content and tell the client to warn
// visitors that anything they post is temporary.
const DEMO_MODE = process.env.DEMO_SEED === 'true';

app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploads.UPLOAD_DIR, { maxAge: '7d' }));
app.use(readUser);

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'marketplace-api' }));

app.get('/api/config', (_req, res) =>
  res.json({
    demoMode: DEMO_MODE,
    demoLogin: DEMO_MODE ? { email: 'amina@example.com', password: DEMO_PASSWORD } : null,
    defaultCurrency: process.env.DEFAULT_CURRENCY || 'USD',
  })
);

app.use('/api', require('./routes/meta'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/listings', require('./routes/listings'));
app.use('/api/shops', require('./routes/shops'));
app.use('/api/favorites', require('./routes/favorites'));
app.use('/api/conversations', require('./routes/messages'));
app.use('/api/ads', ads.router);
app.use('/api/uploads', uploads.router);

// Serve the built client when the two are deployed together.
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');
if (process.env.SERVE_CLIENT === 'true') {
  app.use(express.static(CLIENT_DIST));
  app.get(/^(?!\/api|\/uploads).*/, (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
}

app.use((_req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Images must be under 5 MB.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side.' });
});

if (DEMO_MODE && isEmpty()) {
  const summary = seedDatabase();
  console.log(
    `[demo] Seeded ${summary.listings} listings across ${summary.shops} shops. `
    + `Sign in as amina@example.com / ${summary.password}`
  );
}

app.listen(PORT, () => console.log(`Marketplace API listening on http://localhost:${PORT}`));
