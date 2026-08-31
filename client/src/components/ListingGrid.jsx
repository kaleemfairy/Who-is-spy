import { useNavigate } from 'react-router-dom';
import ListingCard from './ListingCard';
import { useFavorites } from '../lib/contexts';

export default function ListingGrid({ listings }) {
  const favorites = useFavorites();
  const navigate = useNavigate();

  const toggle = async (listing) => {
    const { needsAuth } = await favorites.toggle(listing);
    if (needsAuth) navigate('/account?next=save');
  };

  return (
    <div className="grid">
      {listings.map((listing) => (
        <ListingCard
          key={listing.id}
          listing={listing}
          isFavorite={favorites.has(listing.id)}
          onToggleFavorite={toggle}
        />
      ))}
    </div>
  );
}
