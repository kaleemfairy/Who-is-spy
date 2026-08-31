import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/contexts';
import { useFavorites } from '../lib/contexts';
import { useAsync } from '../lib/useAsync';
import ListingGrid from '../components/ListingGrid';
import { EmptyState, ErrorNote, Spinner } from '../components/Bits';

export default function Saved() {
  const { user, loading: authLoading } = useAuth();
  const favorites = useFavorites();
  const { data, loading, error } = useAsync(
    () => (user ? api.favorites() : Promise.resolve({ listings: [] })),
    [user?.id, favorites.count]
  );

  if (authLoading) return <Spinner />;
  if (!user) {
    return (
      <div className="container section auth-shell card card-pad stack">
        <h2>Sign in to see saved items</h2>
        <p className="muted">Your saved list follows you across devices.</p>
        <Link to="/account" className="btn btn-primary">
          Sign in or register
        </Link>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1>Saved items</h1>
      <p className="muted" style={{ marginBottom: 18 }}>
        Things you tapped the heart on.
      </p>
      <ErrorNote>{error}</ErrorNote>
      {loading ? (
        <Spinner />
      ) : data?.listings?.length ? (
        <ListingGrid listings={data.listings} />
      ) : (
        <EmptyState
          icon="♡"
          title="Nothing saved yet"
          action={
            <Link to="/browse" className="btn btn-primary">
              Browse listings
            </Link>
          }
        >
          Tap the heart on any listing to keep it here.
        </EmptyState>
      )}
    </div>
  );
}
