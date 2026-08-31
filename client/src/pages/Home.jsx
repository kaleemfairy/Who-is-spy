import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import ListingGrid from '../components/ListingGrid';
import AdSlot from '../components/AdSlot';
import { EmptyState, ErrorNote, Initials, SkeletonGrid } from '../components/Bits';
import { CATEGORY_ART } from '../lib/format';

export default function Home() {
  const { data, loading, error } = useAsync(() => api.home());
  const categories = useAsync(() => api.categories());
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  const stats = data?.stats;

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Give good things a second life</h1>
          <p>
            Buy and sell used gear near you — and if you deal regularly, open a shop page and put
            your stock in front of local buyers.
          </p>
          <form
            className="hero-search"
            onSubmit={(event) => {
              event.preventDefault();
              navigate(`/browse${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
            }}
          >
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What are you looking for?"
              aria-label="Search listings"
            />
            <button className="btn btn-accent btn-lg" type="submit">
              Search
            </button>
          </form>
          {stats && (
            <div className="hero-stats">
              <div>
                <strong>{stats.listings.toLocaleString()}</strong>
                <span>items for sale</span>
              </div>
              <div>
                <strong>{stats.shops.toLocaleString()}</strong>
                <span>shops advertising</span>
              </div>
              <div>
                <strong>{stats.members.toLocaleString()}</strong>
                <span>members</span>
              </div>
              <div>
                <strong>{stats.sold.toLocaleString()}</strong>
                <span>items rehomed</span>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="container">
        <section className="section">
          <div className="section-head">
            <h2>Browse by category</h2>
            <Link to="/browse">See everything →</Link>
          </div>
          <div className="category-strip">
            {(categories.data?.categories || []).map((cat) => (
              <Link key={cat.slug} to={`/browse?category=${cat.slug}`} className="category-tile">
                <div className="icon">{cat.icon || CATEGORY_ART[cat.slug]?.[0] || '📦'}</div>
                <div className="name">{cat.name}</div>
                <div className="count">{cat.listingCount} items</div>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <AdSlot placement="home-banner" limit={1} />
        </section>

        <ErrorNote>{error}</ErrorNote>

        {data?.featured?.length > 0 && (
          <section className="section">
            <div className="section-head">
              <h2>Promoted right now</h2>
              <Link to="/browse?featured=true">More promoted →</Link>
            </div>
            <ListingGrid listings={data.featured} />
          </section>
        )}

        <section className="section">
          <div className="section-head">
            <h2>Fresh listings</h2>
            <Link to="/browse">See all →</Link>
          </div>
          {loading ? (
            <SkeletonGrid />
          ) : data?.latest?.length ? (
            <ListingGrid listings={data.latest} />
          ) : (
            <EmptyState
              icon="🌱"
              title="Nothing listed yet"
              action={
                <Link to="/sell" className="btn btn-primary">
                  Be the first to sell
                </Link>
              }
            >
              Post the first item and it will show up here.
            </EmptyState>
          )}
        </section>

        {data?.shops?.length > 0 && (
          <section className="section">
            <div className="section-head">
              <h2>Shops on ReMarket</h2>
              <Link to="/shops">All shops →</Link>
            </div>
            <div className="grid">
              {data.shops.map((shop) => (
                <Link key={shop.id} to={`/shops/${shop.slug}`} className="card shop-card">
                  <Initials name={shop.name} />
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: '.95rem' }}>
                      {shop.name} {shop.isVerified && <span className="badge badge-verified">✓</span>}
                    </h3>
                    <p className="faint">{shop.tagline || shop.location}</p>
                    <p className="faint">{shop.listingCount} items</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="section">
          <div className="card card-pad" style={{ display: 'grid', gap: 12 }}>
            <h2>Sell regularly? Open a shop.</h2>
            <p className="muted">
              A shop page collects all your listings in one place, shows your contact details and
              opening pitch, and lets you run promoted banners across the site.
            </p>
            <div className="row wrap">
              <Link to="/shop/new" className="btn btn-primary">
                Open a shop
              </Link>
              <Link to="/sell" className="btn btn-outline">
                Just sell one thing
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
