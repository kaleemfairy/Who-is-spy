import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/contexts';
import { useAsync } from '../lib/useAsync';
import { EmptyState, ErrorNote, Field, Spinner, Thumb } from '../components/Bits';
import { money, timeAgo } from '../lib/format';

const PLACEMENTS = [
  ['home-banner', 'Home page banner'],
  ['browse-sidebar', 'Browse sidebar'],
  ['listing-footer', 'Under listings'],
];

function MyListings() {
  const { user } = useAuth();
  const [status, setStatus] = useState('active');
  const { data, loading, error, reload } = useAsync(
    () => api.listings({ seller: user.id, status, limit: 60 }),
    [user.id, status]
  );
  const [note, setNote] = useState(null);

  const promote = async (listing, days) => {
    setNote(null);
    try {
      await api.promoteListing(listing.id, days);
      setNote(`“${listing.title}” is promoted for the next ${days} days.`);
      reload();
    } catch (err) {
      setNote(err.message);
    }
  };

  return (
    <div className="stack">
      <div className="row wrap">
        {['active', 'reserved', 'sold', 'draft'].map((value) => (
          <button
            key={value}
            type="button"
            className={`chip${status === value ? ' on' : ''}`}
            onClick={() => setStatus(value)}
          >
            {value[0].toUpperCase() + value.slice(1)}
          </button>
        ))}
        <Link to="/sell" className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }}>
          + New listing
        </Link>
      </div>

      {note && <div className="alert alert-info">{note}</div>}
      <ErrorNote>{error}</ErrorNote>

      {loading ? (
        <Spinner />
      ) : data?.listings?.length ? (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price</th>
                <th>Views</th>
                <th>Listed</th>
                <th>Promote</th>
              </tr>
            </thead>
            <tbody>
              {data.listings.map((listing) => (
                <tr key={listing.id}>
                  <td>
                    <div className="row">
                      <div style={{ width: 52, flex: 'none', borderRadius: 8, overflow: 'hidden' }}>
                        <Thumb
                          src={listing.coverImage}
                          category={listing.category}
                          className=""
                          alt=""
                        />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <Link to={`/listing/${listing.id}`} style={{ fontWeight: 600 }}>
                          {listing.title}
                        </Link>
                        <div className="faint">
                          {listing.isFeatured && (
                            <span className="badge badge-promoted">Promoted</span>
                          )}{' '}
                          <Link to={`/sell/${listing.id}`}>Edit</Link>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>{money(listing.price, listing.currency)}</td>
                  <td>{listing.views}</td>
                  <td className="faint">{timeAgo(listing.createdAt)}</td>
                  <td>
                    <div className="row" style={{ gap: 4 }}>
                      {[7, 14, 30].map((days) => (
                        <button
                          key={days}
                          type="button"
                          className="btn btn-sm"
                          onClick={() => promote(listing, days)}
                        >
                          {days}d
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon="📦"
          title={`No ${status} listings`}
          action={
            <Link to="/sell" className="btn btn-primary">
              Post an item
            </Link>
          }
        />
      )}
    </div>
  );
}

function Advertising() {
  const { shopSlug } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.myAds());
  const [form, setForm] = useState({
    title: '',
    body: '',
    placement: 'home-banner',
    targetUrl: '',
    days: 14,
  });
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState(null);

  if (!shopSlug) {
    return (
      <EmptyState
        icon="📣"
        title="Advertising needs a shop"
        action={
          <Link to="/shop/new" className="btn btn-primary">
            Open a shop
          </Link>
        }
      >
        Campaigns run under your shop name, so open one first — it takes a minute.
      </EmptyState>
    );
  }

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await api.createAd({ ...form, days: Number(form.days) });
      setForm({ title: '', body: '', placement: 'home-banner', targetUrl: '', days: 14 });
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (ad) => {
    if (!window.confirm('Stop and delete this campaign?')) return;
    await api.deleteAd(ad.id).catch(() => {});
    reload();
  };

  return (
    <div className="stack">
      <form className="card card-pad stack" onSubmit={submit}>
        <h3>Run a campaign</h3>
        <p className="faint">
          Your banner appears in the placement you choose. Impressions and clicks are counted below.
        </p>
        <Field label="Headline">
          <input
            className="input"
            value={form.title}
            onChange={set('title')}
            maxLength={80}
            required
            placeholder="Refurbished laptops from $180"
          />
        </Field>
        <Field label="Supporting line">
          <input
            className="input"
            value={form.body}
            onChange={set('body')}
            maxLength={240}
            placeholder="Six-month warranty on every device."
          />
        </Field>
        <div className="field-row">
          <Field label="Placement">
            <select className="select" value={form.placement} onChange={set('placement')}>
              {PLACEMENTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Run for (days)">
            <input
              className="input"
              type="number"
              min="1"
              max="90"
              value={form.days}
              onChange={set('days')}
            />
          </Field>
        </div>
        <Field label="Link" hint={`Defaults to your shop page (/shops/${shopSlug}).`}>
          <input
            className="input"
            value={form.targetUrl}
            onChange={set('targetUrl')}
            placeholder={`/shops/${shopSlug}`}
          />
        </Field>
        <ErrorNote>{formError}</ErrorNote>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Starting…' : 'Start campaign'}
        </button>
      </form>

      <ErrorNote>{error}</ErrorNote>

      {loading ? (
        <Spinner />
      ) : data?.ads?.length ? (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Placement</th>
                <th>Views</th>
                <th>Clicks</th>
                <th>CTR</th>
                <th>Ends</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.ads.map((ad) => (
                <tr key={ad.id}>
                  <td>
                    <strong>{ad.title}</strong>
                    <div className="faint">{ad.body}</div>
                  </td>
                  <td className="faint">
                    {PLACEMENTS.find(([p]) => p === ad.placement)?.[1] || ad.placement}
                  </td>
                  <td>{ad.impressions}</td>
                  <td>{ad.clicks}</td>
                  <td>
                    {ad.impressions ? `${((ad.clicks / ad.impressions) * 100).toFixed(1)}%` : '—'}
                  </td>
                  <td>
                    {ad.isActive ? (
                      <span className="badge badge-new">live</span>
                    ) : (
                      <span className="badge">ended</span>
                    )}
                  </td>
                  <td>
                    <button className="btn btn-sm btn-danger" onClick={() => remove(ad)} type="button">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon="📣" title="No campaigns yet">
          Start one above to put your shop in front of buyers.
        </EmptyState>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user, loading, shopSlug } = useAuth();
  const [tab, setTab] = useState('listings');

  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/account" replace />;

  return (
    <div className="container section">
      <div className="row-between wrap" style={{ marginBottom: 8 }}>
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Hi {user.name.split(' ')[0]} — here is how your selling is going.</p>
        </div>
        <div className="row wrap">
          <Link to="/sell" className="btn btn-primary">
            + Sell an item
          </Link>
          <Link to={shopSlug ? `/shops/${shopSlug}` : '/shop/new'} className="btn btn-outline">
            {shopSlug ? '🏬 My shop' : '🏬 Open a shop'}
          </Link>
        </div>
      </div>

      <div className="tabs">
        <button className={tab === 'listings' ? 'on' : ''} onClick={() => setTab('listings')}>
          My listings
        </button>
        <button className={tab === 'ads' ? 'on' : ''} onClick={() => setTab('ads')}>
          Advertising
        </button>
      </div>

      {tab === 'listings' ? <MyListings /> : <Advertising />}
    </div>
  );
}
