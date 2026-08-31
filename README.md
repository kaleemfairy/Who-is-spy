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

The API is a long-running Node process that writes to disk — the SQLite file and
uploaded photos — so it needs a host that runs a real server. Vercel and Netlify
can host the client, but not this server as written.

### Free demo deployment

`render.yaml` is set up for this: **one** free Render service that builds the web
app and serves it alongside the API, so there is a single URL and no CORS to
configure. Push the repo, then in Render choose **New → Blueprint** and point it
at this repo.

Free instances have no persistent disk, so `DEMO_SEED=true` refills the sample
content whenever the service boots with an empty database, and the app shows a
banner telling visitors their posts are temporary. What that means in practice:

- Anything anyone posts — listings, photos, messages, accounts — is **lost on the
  next restart or deploy**. Good for showing the app; not for real listings.
- Free instances sleep after ~15 minutes idle, so the first visit after a quiet
  spell takes about a minute to wake, and that wake also resets the data.
- Uploaded images disappear with the disk. Listings that referenced them fall
  back to category artwork rather than showing broken images.

### Real deployment

Once you want listings to survive, edit `render.yaml`: drop `DEMO_SEED`, move the
service off the free plan, and mount a disk.

```yaml
    plan: starter          # free instances cannot mount disks
    disk:
      name: remarket-data
      mountPath: /var/data
      sizeGB: 1
    envVars:
      - key: DATA_DIR
        value: /var/data/db
      - key: UPLOAD_DIR
        value: /var/data/uploads
```

Splitting the client onto its own free static site also works — set `CLIENT_URL`
on the API (it drives CORS) and `VITE_SERVER_URL` on the client. Note
`VITE_SERVER_URL` is read at **build** time, so changing it needs a rebuild. Left
unset, the client calls the origin it was served from, which is what the
single-service setup above relies on.

Whichever shape you pick:

- **Set `JWT_SECRET`** to a long random string (`render.yaml` has Render generate
  one). Changing it later signs everyone out.
- **Node 22.13+** is required for the built-in `node:sqlite`. `server/package.json`
  declares it in `engines`; set `NODE_VERSION` if your host ignores that.
- Run `npm run seed` by hand to reload demo data — it wipes the database first, so
  never point it at real data.

Other hosts that fit: Railway, Fly.io, or any small VPS. To run entirely free with
real persistence, the API has to stop writing to local disk — move the database to
a hosted Postgres and uploads to object storage such as S3 or Cloudflare R2.
`server/db.js` is the only file that talks to the database, though its queries are
synchronous today, so a Postgres move makes every route async.

## Native app

The web app is responsive and installable, so it works as a phone app today. A
React Native client would reuse this API unchanged — the only mobile-specific
work is the UI.
