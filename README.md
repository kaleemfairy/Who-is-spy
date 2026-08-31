# ReMarket

A marketplace for buying and selling used things, where regular sellers can open a
shop page and advertise their stock across the site.

The client is a responsive React web app (installable as a PWA); the API is Node +
Express on SQLite. Both run with no external services to configure.

## What it does

**Buying**
- Browse and search listings, filter by category, condition, price range and location, sort by newest / price / views.
- Listing pages with a photo gallery, condition and location details, seller profile and similar items.
- Save items to a favourites list that follows the account.
- Message a seller about a specific item; each item/buyer pair gets its own thread with unread counts.

**Selling**
- Post a listing with up to 8 photos, price (7 currencies), condition, category, location and a negotiable flag.
- Edit a listing, or mark it reserved, sold or draft.
- A dashboard listing everything you have posted, with view counts.

**Shops and advertising**
- Open a shop: name, tagline, description, category, location, phone, WhatsApp, website and a banner. Existing listings move into the shop automatically.
- Public shop page with contact buttons and the shop's stock.
- **Promote a listing** for 7/14/30 days — it sorts ahead of other results and carries a "Promoted" badge.
- **Run banner campaigns** in one of three placements (home banner, browse sidebar, under listings), with impressions, clicks and CTR reported back in the dashboard.

## Running it locally

Two terminals, Node 22.13 or newer (the API uses the built-in `node:sqlite`).

```bash
# 1. API — http://localhost:4000
cd server
npm install
npm run seed     # optional: demo members, shops, listings and campaigns
npm start

# 2. Web app — http://localhost:5173
cd client
npm install
npm run dev
```

The seed script prints the demo sign-in: any of the demo emails
(`amina@example.com`, `daniel@example.com`, `priya@example.com`, `tom@example.com`)
with the password `password123`. Re-running `npm run seed` wipes and refills the
database.

Copy `server/.env.example` to `server/.env` (or export the variables) to change the
port, JWT secret, allowed origins, storage paths or default currency. The client
reads `VITE_SERVER_URL`; without it, it talks to `http://localhost:4000`.

## Layout

```
server/
  index.js          Express app, error handling, static uploads
  db.js             SQLite schema, seed categories, query helpers
  seed.js           Demo data
  lib/              auth (JWT), validation helpers, row serializers
  routes/           auth, listings, shops, favorites, messages, ads, uploads, meta
client/
  src/lib/          API client, auth + favourites providers, data-loading hook
  src/components/   Layout, listing cards, ad slots, image uploader, shared bits
  src/pages/        Home, Browse, ListingDetail, SellForm, Shops, ShopPage,
                    ShopForm, Dashboard, Saved, Inbox, Account
```

## API

All responses are JSON. Authenticated calls send `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register`, `/api/auth/login` | Create an account, sign in |
| `GET`/`PATCH` | `/api/auth/me` | Current user and profile edits |
| `GET` | `/api/home`, `/api/categories` | Home payload, categories and conditions |
| `GET` | `/api/listings` | Search: `q`, `category`, `condition`, `location`, `minPrice`, `maxPrice`, `featured`, `sort`, `page` |
| `GET`/`POST`/`PATCH`/`DELETE` | `/api/listings/:id` | Read, create, edit, remove |
| `POST` | `/api/listings/:id/promote` | Promote for `days` |
| `GET`/`POST`/`PATCH` | `/api/shops`, `/api/shops/:slug` | Shop directory, page, create, edit |
| `GET`/`POST`/`DELETE` | `/api/favorites` | Saved items |
| `GET`/`POST` | `/api/conversations`, `/api/conversations/:id` | Threads and messages |
| `GET`/`POST`/`DELETE` | `/api/ads`, `/api/ads/mine` | Campaigns; `POST /api/ads/:id/click` records a click |
| `POST` | `/api/uploads` | Multipart image upload (8 files, 5 MB each) |

## Hosting it online

The API is a long-running Node process that writes to disk (SQLite + uploaded
images), so it needs a host that gives you a **persistent disk**, not a
serverless/edge platform. Vercel and Netlify can host the client, but not this
server as written.

There are two shapes. Both are described by `render.yaml`, which Render picks up
as a Blueprint — push the repo, then **New → Blueprint** and point it at this
repo.

**One service (simplest).** The API also serves the built client, so there is one
URL, no CORS setup and no `VITE_SERVER_URL` to keep in sync:

```yaml
buildCommand: cd ../client && npm install && npm run build && cd ../server && npm install
startCommand: node index.js
envVars:
  - key: SERVE_CLIENT
    value: "true"
```

**Two services (what `render.yaml` ships with).** API as a web service, client as
a free static site. Point them at each other: `CLIENT_URL` on the API is the
client's URL (it drives CORS), and `VITE_SERVER_URL` on the client is the API's
URL. `VITE_SERVER_URL` is read at **build** time, so changing it needs a rebuild,
not just a restart.

Either way:

- **A disk is required.** `render.yaml` mounts one at `/var/data` with
  `DATA_DIR=/var/data/db` and `UPLOAD_DIR=/var/data/uploads`. Without it, every
  deploy wipes the database and all uploaded images. Render's free instances do
  not support disks, so the API needs a paid instance; free instances also sleep
  after ~15 minutes idle and take about a minute to wake.
- **Set `JWT_SECRET`** to a long random string (`render.yaml` has Render generate
  one). Changing it later signs everyone out.
- **Node 22.13+** is required for the built-in `node:sqlite`. `server/package.json`
  declares it in `engines`; set `NODE_VERSION` if your host ignores that.
- **Seed once, if you want the demo data:** run `npm run seed` in the host's shell.
  It wipes the database, so never run it against real data.

Other hosts that fit the same shape: Railway, Fly.io, or any small VPS
(`git pull`, `npm install`, run it under systemd or PM2 behind nginx).

The two things to change before real traffic: move uploads to S3/Cloudflare R2 so
they are not tied to one disk, and — if you ever need more than one API instance —
move `server/db.js` to Postgres, since SQLite on a mounted disk assumes a single
writer.

## Native app

The web app is responsive and installable, so it works as a phone app today. A
React Native client would reuse this API unchanged — the only mobile-specific
work is the UI.
