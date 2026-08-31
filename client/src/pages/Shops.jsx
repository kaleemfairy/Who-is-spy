import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { EmptyState, ErrorNote, Initials } from '../components/Bits';

export default function Shops() {
  const [q, setQ] = useState('');
  const [applied, setApplied] = useState('');
  const { data, loading, error } = useAsync(() => api.shops({ q: applied }), [applied]);

  return (
    <div className="container section">
      <div className="row-between wrap" style={{ marginBottom: 18 }}>
        <div>
          <h1>Shops</h1>
          <p className="muted">Sellers who deal regularly and advertise their stock here.</p>
        </div>
        <Link to="/shop/new" className="btn btn-primary">
          Open your shop
        </Link>
      </div>

      <form
        className="search-box"
        style={{ maxWidth: 420, marginBottom: 20 }}
        onSubmit={(event) => {
          event.preventDefault();
          setApplied(q.trim());
        }}
      >
        <span className="search-icon" aria-hidden="true">🔍</span>
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search shops"
          aria-label="Search shops"
        />
      </form>

      <ErrorNote>{error}</ErrorNote>

      {loading ? (
        <div className="empty">Loading…</div>
      ) : data?.shops?.length ? (
        <div className="grid">
          {data.shops.map((shop) => (
            <Link key={shop.id} to={`/shops/${shop.slug}`} className="card shop-card">
              <Initials name={shop.name} />
              <div style={{ minWidth: 0 }}>
                <h3 style={{ fontSize: '.96rem' }}>
                  {shop.name} {shop.isVerified && <span className="badge badge-verified">✓</span>}
                </h3>
                <p className="faint">{shop.tagline || 'Second-hand seller'}</p>
                <p className="faint">
                  {shop.location || 'Anywhere'} · {shop.listingCount} items
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="🏬"
          title="No shops yet"
          action={
            <Link to="/shop/new" className="btn btn-primary">
              Open the first shop
            </Link>
          }
        >
          Shops give regular sellers a page of their own.
        </EmptyState>
      )}
    </div>
  );
}
