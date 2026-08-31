import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/contexts';
import { useFavorites } from '../lib/contexts';
import { api } from '../lib/api';
import DemoBanner from './DemoBanner';

function SearchField({ className = '' }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [q, setQ] = useState(params.get('q') || '');

  return (
    <form
      className={`search-box ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        navigate(`/browse${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
      }}
    >
      <span className="search-icon" aria-hidden="true">🔍</span>
      <input
        className="input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search phones, sofas, bikes…"
        aria-label="Search listings"
      />
    </form>
  );
}

export default function Layout() {
  const { user, logout, shopSlug } = useAuth();
  const favorites = useFavorites();
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    api
      .conversations()
      .then(({ conversations }) =>
        live && setUnread(conversations.reduce((sum, c) => sum + c.unread, 0))
      )
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user, location.pathname]);

  // The badge is derived so signing out does not need a reset.
  const unreadCount = user ? unread : 0;

  return (
    <>
      <DemoBanner />
      <header className="header">
        <div className="container">
          <Link to="/" className="logo">
            <span className="logo-mark">♻</span>
            <span>ReMarket</span>
          </Link>
          <SearchField key={location.pathname} className="header-search" />
          <nav className="header-nav">
            <NavLink to="/browse" className="nav-link desktop-only">
              <span aria-hidden="true">🧭</span> <span className="nav-label">Browse</span>
            </NavLink>
            <NavLink to="/shops" className="nav-link desktop-only">
              <span aria-hidden="true">🏬</span> <span className="nav-label">Shops</span>
            </NavLink>
            {user ? (
              <>
                <NavLink to="/saved" className="nav-link desktop-only">
                  <span aria-hidden="true">♥</span> <span className="nav-label">Saved</span>
                  {favorites.count > 0 && <span className="nav-count">{favorites.count}</span>}
                </NavLink>
                <NavLink to="/inbox" className="nav-link">
                  <span aria-hidden="true">✉</span> <span className="nav-label">Inbox</span>
                  {unreadCount > 0 && <span className="nav-count">{unreadCount}</span>}
                </NavLink>
                <NavLink to="/dashboard" className="nav-link">
                  <span aria-hidden="true">📊</span> <span className="nav-label">Dashboard</span>
                </NavLink>
                <button
                  type="button"
                  className="nav-link desktop-only"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', font: 'inherit' }}
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  Sign out
                </button>
                <Link to="/sell" className="btn btn-primary btn-sm">
                  + Sell
                </Link>
              </>
            ) : (
              <>
                <Link to="/account" className="nav-link">
                  Sign in
                </Link>
                <Link to="/sell" className="btn btn-primary btn-sm">
                  + Sell
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <div className="mobile-search container">
        <SearchField />
      </div>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-cols">
            <div>
              <h5>ReMarket</h5>
              <p>Buy and sell pre-loved things, and put your shop in front of local buyers.</p>
            </div>
            <div>
              <h5>Buy</h5>
              <Link to="/browse">All listings</Link>
              <Link to="/browse?sort=price-low">Cheapest first</Link>
              <Link to="/shops">Browse shops</Link>
            </div>
            <div>
              <h5>Sell</h5>
              <Link to="/sell">Post an item</Link>
              <Link to={shopSlug ? `/shops/${shopSlug}` : '/shop/new'}>
                {shopSlug ? 'My shop' : 'Open a shop'}
              </Link>
              <Link to="/dashboard">Advertise</Link>
            </div>
            <div>
              <h5>Account</h5>
              <Link to="/account">{user ? 'Profile' : 'Sign in'}</Link>
              <Link to="/saved">Saved items</Link>
              <Link to="/inbox">Messages</Link>
            </div>
          </div>
          <p className="faint" style={{ marginTop: 24 }}>
            Meet in public places, check items before paying, and never send money in advance.
          </p>
        </div>
      </footer>

      <nav className="mobile-nav">
        <NavLink to="/" end>
          <span className="icon" aria-hidden="true">🏠</span> Home
        </NavLink>
        <NavLink to="/browse">
          <span className="icon" aria-hidden="true">🧭</span> Browse
        </NavLink>
        <NavLink to="/sell">
          <span className="icon" aria-hidden="true">➕</span> Sell
        </NavLink>
        <NavLink to="/saved">
          <span className="icon" aria-hidden="true">♥</span> Saved
        </NavLink>
        <NavLink to={user ? '/dashboard' : '/account'}>
          <span className="icon" aria-hidden="true">👤</span> {user ? 'Me' : 'Sign in'}
        </NavLink>
      </nav>
    </>
  );
}
