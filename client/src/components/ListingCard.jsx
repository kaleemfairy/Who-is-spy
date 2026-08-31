import { Link } from 'react-router-dom';
import { money, timeAgo } from '../lib/format';
import { Thumb } from './Bits';

export default function ListingCard({ listing, onToggleFavorite, isFavorite }) {
  return (
    <article className="listing-card">
      {listing.isFeatured && <span className="badge badge-promoted badge-float">Promoted</span>}
      {listing.status === 'sold' && <span className="badge badge-sold badge-float">Sold</span>}
      {onToggleFavorite && (
        <button
          type="button"
          className={`fav-btn${isFavorite ? ' on' : ''}`}
          aria-label={isFavorite ? 'Remove from saved' : 'Save this item'}
          onClick={(event) => {
            event.preventDefault();
            onToggleFavorite(listing);
          }}
        >
          {isFavorite ? '♥' : '♡'}
        </button>
      )}
      <Link to={`/listing/${listing.id}`}>
        <Thumb src={listing.coverImage} category={listing.category} alt={listing.title} />
      </Link>
      <div className="body">
        <Link to={`/listing/${listing.id}`} className="price">
          {money(listing.price, listing.currency)}
          {listing.isNegotiable && <span className="faint" style={{ fontWeight: 500 }}> · neg.</span>}
        </Link>
        <Link to={`/listing/${listing.id}`} className="title">
          {listing.title}
        </Link>
        <div className="meta">
          <span>{listing.location || 'Anywhere'}</span>
          <span>{timeAgo(listing.createdAt)}</span>
        </div>
        {listing.shop && (
          <Link to={`/shops/${listing.shop.slug}`} className="faint" style={{ fontWeight: 600 }}>
            {listing.shop.name}
            {listing.shop.isVerified && ' ✓'}
          </Link>
        )}
      </div>
    </article>
  );
}
