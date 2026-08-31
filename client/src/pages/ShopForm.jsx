import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/contexts';
import { useAsync } from '../lib/useAsync';
import { EmptyState, ErrorNote, Field, Spinner } from '../components/Bits';
import ImageUploader from '../components/ImageUploader';

const initialForm = (shop, user) => ({
  name: shop?.name || '',
  tagline: shop?.tagline || '',
  description: shop?.description || '',
  category: shop?.category || '',
  location: shop?.location || user.location || '',
  phone: shop?.phone || user.phone || '',
  whatsapp: shop?.whatsapp || '',
  website: shop?.website || '',
  logoUrl: shop?.logoUrl || '',
  bannerUrl: shop?.bannerUrl || '',
});

function Editor({ shop, user, categories }) {
  const editing = Boolean(shop);
  const { setShopSlug } = useAuth();
  const [form, setForm] = useState(() => initialForm(shop, user));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { shop: saved } = editing
        ? await api.updateShop(shop.slug, form)
        : await api.createShop(form);
      setShopSlug(saved.slug);
      navigate(`/shops/${saved.slug}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className="card card-pad stack" onSubmit={submit}>
      <Field label="Shop name">
        <input
          className="input"
          value={form.name}
          onChange={set('name')}
          required
          maxLength={80}
          placeholder="e.g. Nairobi Tech Resale"
        />
      </Field>

      <Field label="Tagline" hint="One line buyers see under your name.">
        <input
          className="input"
          value={form.tagline}
          onChange={set('tagline')}
          maxLength={140}
          placeholder="Refurbished laptops and phones, 6-month warranty"
        />
      </Field>

      <div className="field-row">
        <Field label="Main category">
          <select className="select" value={form.category} onChange={set('category')}>
            <option value="">Mixed / everything</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Location">
          <input className="input" value={form.location} onChange={set('location')} />
        </Field>
      </div>

      <div className="field-row">
        <Field label="Phone">
          <input className="input" value={form.phone} onChange={set('phone')} />
        </Field>
        <Field label="WhatsApp" hint="Adds a chat button to your shop page.">
          <input className="input" value={form.whatsapp} onChange={set('whatsapp')} />
        </Field>
      </div>

      <Field label="Website">
        <input
          className="input"
          type="url"
          value={form.website}
          onChange={set('website')}
          placeholder="https://"
        />
      </Field>

      <Field label="Banner image" hint="Shown across the top of your shop page.">
        <ImageUploader
          max={1}
          value={form.bannerUrl ? [form.bannerUrl] : []}
          onChange={(urls) => setForm((f) => ({ ...f, bannerUrl: urls[0] || '' }))}
        />
      </Field>

      <Field label="About your shop">
        <textarea
          className="textarea"
          value={form.description}
          onChange={set('description')}
          placeholder="What you sell, how you check your stock, delivery and returns."
        />
      </Field>

      <ErrorNote>{error}</ErrorNote>

      <button className="btn btn-primary btn-lg" type="submit" disabled={busy}>
        {busy ? 'Saving…' : editing ? 'Save shop' : 'Open my shop'}
      </button>
      {!editing && (
        <p className="faint center">
          Listings you have already posted move into the shop automatically.
        </p>
      )}
    </form>
  );
}

export default function ShopForm({ mode = 'new' }) {
  const editing = mode === 'edit';
  const { user, loading: authLoading, shopSlug } = useAuth();
  const meta = useAsync(() => api.categories());
  const existing = useAsync(
    () => (editing && shopSlug ? api.shop(shopSlug) : Promise.resolve({ shop: null })),
    [editing ? shopSlug || '' : '']
  );

  if (authLoading) return <Spinner />;
  if (!user) {
    return (
      <div className="container section auth-shell card card-pad stack">
        <h2>Sign in first</h2>
        <p className="muted">A shop is attached to your account, so you need one to open it.</p>
        <Link to="/account" className="btn btn-primary">
          Sign in or register
        </Link>
      </div>
    );
  }
  if (!editing && shopSlug) {
    return (
      <div className="container section auth-shell card card-pad stack">
        <h2>You already have a shop</h2>
        <Link to={`/shops/${shopSlug}`} className="btn btn-primary">
          Visit my shop
        </Link>
        <Link to="/shop/edit" className="btn btn-outline">
          Edit it
        </Link>
      </div>
    );
  }
  if (editing && !shopSlug) {
    return (
      <div className="container section">
        <EmptyState
          icon="🏬"
          title="You have not opened a shop yet"
          action={
            <Link to="/shop/new" className="btn btn-primary">
              Open one now
            </Link>
          }
        />
      </div>
    );
  }
  if (meta.loading || existing.loading) return <Spinner />;

  return (
    <div className="container section" style={{ maxWidth: 720 }}>
      <h1>{editing ? 'Edit your shop' : 'Open your shop'}</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        A shop page gathers all your listings, shows buyers how to reach you, and unlocks promoted
        banners across ReMarket.
      </p>
      <Editor
        key={existing.data?.shop?.slug || 'new'}
        shop={existing.data?.shop || null}
        user={user}
        categories={meta.data?.categories || []}
      />
    </div>
  );
}
