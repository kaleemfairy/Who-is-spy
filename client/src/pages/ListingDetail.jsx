import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useAuth } from '../lib/contexts';
import { useFavorites } from '../lib/contexts';
import { money, monthYear, timeAgo } from '../lib/format';
import { EmptyState, ErrorNote, Initials, Spinner, Thumb } from '../components/Bits';
import ListingGrid from '../components/ListingGrid';
import AdSlot from '../components/AdSlot';

export default function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const favorites = useFavorites();
  const navigate = useNavigate();
  const { data, loading, error } = useAsync(() => api.listing(id), [id]);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);

  if (loading) return <Spinner />;
  if (error) {
    return (
      <div className="container section">
        <EmptyState icon="🚫" title="Listing unavailable">
          {error}
        </EmptyState>
      </div>
    );
  }

  const listing = data.listing;
  const isOwner = user?.id === listing.seller.id;
  const images = listing.images.length ? listing.images : [null];

  const contactSeller = async (event) => {
    event.preventDefault();
    if (!user) return navigate('/account');
    setSending(true);
    setSendError(null);
    try {
      const { conversationId } = await api.startConversation({
        listingId: listing.id,
        body: message.trim() || `Hi, is "${listing.title}" still available?`,
      });
      navigate(`/inbox/${conversationId}`);
    } catch (err) {
      setSendError(err.message);
      setSending(false);
    }
  };

  return (
    <div className="container section">
      <p className="faint" style={{ marginBottom: 14 }}>
        <Link to="/browse">Browse</Link> ›{' '}
        <Link to={`/browse?category=${listing.category}`}>{listing.categoryName}</Link> › {listing.title}
      </p>

      <div className="detail-grid">
        <div className="stack">
          <div>
            <div className="gallery-main">
              {images[active] ? (
                <Thumb
                  src={images[active]}
                  category={listing.category}
                  className=""
                  alt={listing.title}
                />
              ) : (
                <Thumb src={null} category={listing.category} className="" alt={listing.title} />
              )}
            </div>
            {images.length > 1 && (
              <div className="gallery-strip">
                {images.map((src, index) => (
                  <button
                    key={index}
                    type="button"
                    className={index === active ? 'on' : ''}
                    onClick={() => setActive(index)}
                    aria-label={`Photo ${index + 1}`}
                  >
                    <Thumb src={src} category={listing.category} className="" alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad stack">
            <h2>Description</h2>
            <p className="description">
              {listing.description || 'The seller has not added a description.'}
            </p>
            <dl className="spec-list">
              <dt>Condition</dt>
              <dd>{listing.conditionLabel}</dd>
              <dt>Category</dt>
              <dd>{listing.categoryName}</dd>
              <dt>Location</dt>
              <dd>{listing.location || 'Not given'}</dd>
              <dt>Listed</dt>
              <dd>{timeAgo(listing.createdAt)}</dd>
              <dt>Views</dt>
              <dd>{listing.views}</dd>
            </dl>
          </div>

          <AdSlot placement="listing-footer" limit={1} />
        </div>

        <aside className="stack">
          <div className="card card-pad stack">
            <div className="row wrap" style={{ gap: 6 }}>
              {listing.isFeatured && <span className="badge badge-promoted">Promoted</span>}
              {listing.status === 'sold' && <span className="badge badge-sold">Sold</span>}
              {listing.status === 'reserved' && <span className="badge">Reserved</span>}
              <span className="badge">{listing.conditionLabel}</span>
            </div>
            <h1 style={{ fontSize: '1.3rem' }}>{listing.title}</h1>
            <div className="price-tag">
              {money(listing.price, listing.currency)}
              {listing.isNegotiable && (
                <span className="muted" style={{ fontSize: '.85rem', fontWeight: 500 }}>
                  {' '}· negotiable
                </span>
              )}
            </div>
            <p className="faint">
              {listing.location || 'Location not given'} · {timeAgo(listing.createdAt)}
            </p>

            {isOwner ? (
              <div className="row wrap">
                <Link to={`/sell/${listing.id}`} className="btn btn-primary grow">
                  Edit listing
                </Link>
                <Link to="/dashboard" className="btn btn-outline">
                  Dashboard
                </Link>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className={`btn ${favorites.has(listing.id) ? 'btn-danger' : 'btn-outline'}`}
                  onClick={async () => {
                    const { needsAuth } = await favorites.toggle(listing);
                    if (needsAuth) navigate('/account');
                  }}
                >
                  {favorites.has(listing.id) ? '♥ Saved' : '♡ Save this item'}
                </button>
                <form className="stack" onSubmit={contactSeller}>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 84 }}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Hi, is "${listing.title}" still available?`}
                  />
                  <ErrorNote>{sendError}</ErrorNote>
                  <button className="btn btn-primary" type="submit" disabled={sending}>
                    {sending ? 'Sending…' : 'Message the seller'}
                  </button>
                </form>
              </>
            )}
          </div>

          <div className="card card-pad stack">
            <h3>Seller</h3>
            <div className="row">
              <Initials name={listing.seller.name} />
              <div>
                <strong>{listing.seller.name}</strong>
                <p className="faint">
                  {listing.seller.location || 'Location not given'} · member since{' '}
                  {monthYear(listing.seller.memberSince)}
                </p>
              </div>
            </div>
            {listing.shop && (
              <Link to={`/shops/${listing.shop.slug}`} className="btn btn-outline btn-block">
                🏬 Visit {listing.shop.name}
                {listing.shop.isVerified && ' ✓'}
              </Link>
            )}
            <p className="faint">
              Meet in a public place and check the item before you pay. Never send money in advance.
            </p>
          </div>
        </aside>
      </div>

      {data.related?.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Similar items</h2>
            <Link to={`/browse?category=${listing.category}`}>More in {listing.categoryName} →</Link>
          </div>
          <ListingGrid listings={data.related} />
        </section>
      )}
    </div>
  );
}
