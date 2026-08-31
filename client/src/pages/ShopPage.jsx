import { Link, useParams } from 'react-router-dom';
import { api, assetUrl } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useAuth } from '../lib/contexts';
import { EmptyState, Initials, Spinner } from '../components/Bits';
import ListingGrid from '../components/ListingGrid';
import { monthYear } from '../lib/format';

export default function ShopPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, loading, error } = useAsync(() => api.shop(slug), [slug]);

  if (loading) return <Spinner />;
  if (error) {
    return (
      <div className="container section">
        <EmptyState icon="🏬" title="Shop not found">
          {error}
        </EmptyState>
      </div>
    );
  }

  const { shop, listings } = data;
  const isOwner = user?.id === shop.ownerId;

  return (
    <div className="container section">
      {shop.bannerUrl ? (
        <img
          src={assetUrl(shop.bannerUrl)}
          alt=""
          style={{ height: 150, width: '100%', objectFit: 'cover', borderRadius: 18 }}
        />
      ) : (
        <div className="shop-banner">🏬</div>
      )}

      <div className="card card-pad" style={{ marginTop: -32, position: 'relative', zIndex: 1 }}>
        <div className="row-between wrap">
          <div className="row">
            <Initials name={shop.name} />
            <div>
              <h1 style={{ fontSize: '1.4rem' }}>
                {shop.name}{' '}
                {shop.isVerified && <span className="badge badge-verified">Verified</span>}
              </h1>
              <p className="muted">{shop.tagline}</p>
              <p className="faint">
                {shop.location || 'Anywhere'} · {shop.listingCount} listings ·{' '}
                {shop.soldCount} sold · since {monthYear(shop.createdAt)}
              </p>
            </div>
          </div>
          <div className="row wrap">
            {shop.phone && (
              <a className="btn btn-outline" href={`tel:${shop.phone}`}>
                📞 Call
              </a>
            )}
            {shop.whatsapp && (
              <a
                className="btn btn-outline"
                href={`https://wa.me/${shop.whatsapp.replace(/[^\d]/g, '')}`}
                target="_blank"
                rel="noreferrer"
              >
                💬 WhatsApp
              </a>
            )}
            {shop.website && (
              <a className="btn btn-outline" href={shop.website} target="_blank" rel="noreferrer">
                🔗 Website
              </a>
            )}
            {isOwner && (
              <Link to="/shop/edit" className="btn btn-primary">
                Edit shop
              </Link>
            )}
          </div>
        </div>

        {shop.description && (
          <p className="description" style={{ marginTop: 16 }}>
            {shop.description}
          </p>
        )}
      </div>

      <section className="section">
        <div className="section-head">
          <h2>In stock</h2>
          {isOwner && (
            <Link to="/sell">Add an item →</Link>
          )}
        </div>
        {listings.length ? (
          <ListingGrid listings={listings} />
        ) : (
          <EmptyState icon="📦" title="Nothing listed yet">
            {isOwner ? 'Post your first item to fill this page.' : 'Check back soon.'}
          </EmptyState>
        )}
      </section>
    </div>
  );
}
