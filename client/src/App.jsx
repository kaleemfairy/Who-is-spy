import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Browse from './pages/Browse';
import ListingDetail from './pages/ListingDetail';
import SellForm from './pages/SellForm';
import Shops from './pages/Shops';
import ShopPage from './pages/ShopPage';
import ShopForm from './pages/ShopForm';
import Dashboard from './pages/Dashboard';
import Saved from './pages/Saved';
import Inbox from './pages/Inbox';
import Account from './pages/Account';
import NotFound from './pages/NotFound';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="browse" element={<Browse />} />
          <Route path="listing/:id" element={<ListingDetail />} />
          <Route path="sell" element={<SellForm />} />
          <Route path="sell/:id" element={<SellForm />} />
          <Route path="shops" element={<Shops />} />
          <Route path="shops/:slug" element={<ShopPage />} />
          <Route path="shop/new" element={<ShopForm mode="new" />} />
          <Route path="shop/edit" element={<ShopForm mode="edit" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="saved" element={<Saved />} />
          <Route path="inbox" element={<Inbox />} />
          <Route path="inbox/:id" element={<Inbox />} />
          <Route path="account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
