import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/contexts';
import { useAsync } from '../lib/useAsync';
import { EmptyState, ErrorNote, Field, Spinner } from '../components/Bits';
import ImageUploader from '../components/ImageUploader';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'NGN', 'KES', 'PKR'];

const initialForm = (listing, user) =>
  listing
    ? {
        title: listing.title,
        description: listing.description,
        price: String(listing.price),
        currency: listing.currency,
        category: listing.category,
        condition: listing.condition,
        location: listing.location || '',
        isNegotiable: listing.isNegotiable,
        status: listing.status,
        images: listing.images,
      }
    : {
        title: '',
        description: '',
        price: '',
        currency: 'USD',
        category: 'electronics',
        condition: 'used-good',
        location: user.location || '',
        isNegotiable: false,
        status: 'active',
        images: [],
      };

function Editor({ listing, user, categories, conditions }) {
  const [form, setForm] = useState(() => initialForm(listing, user));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const editing = Boolean(listing);

  const set = (key) => (event) =>
    setForm((f) => ({
      ...f,
      [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
    }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { listing: saved } = editing
        ? await api.updateListing(listing.id, form)
        : await api.createListing(form);
      navigate(`/listing/${saved.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this listing for good?')) return;
    try {
      await api.deleteListing(listing.id);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="card card-pad stack" onSubmit={submit}>
      <Field label="Photos">
        <ImageUploader
          value={form.images}
          onChange={(images) => setForm((f) => ({ ...f, images }))}
        />
      </Field>

      <Field label="Title" hint="What is it? Include the brand and model.">
        <input
          className="input"
          value={form.title}
          onChange={set('title')}
          placeholder="e.g. iPhone 12 128GB, unlocked"
          required
          maxLength={120}
        />
      </Field>

      <div className="field-row">
        <Field label="Price">
          <input
            className="input"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={set('price')}
            required
          />
        </Field>
        <Field label="Currency">
          <select className="select" value={form.currency} onChange={set('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <label className="checkbox">
        <input type="checkbox" checked={form.isNegotiable} onChange={set('isNegotiable')} />
        Price is negotiable
      </label>

      <div className="field-row">
        <Field label="Category">
          <select className="select" value={form.category} onChange={set('category')}>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Condition">
          <select className="select" value={form.condition} onChange={set('condition')}>
            {conditions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Location" hint="Where can a buyer collect it?">
        <input className="input" value={form.location} onChange={set('location')} />
      </Field>

      <Field label="Description" hint="Age, faults, what is included, why you are selling.">
        <textarea className="textarea" value={form.description} onChange={set('description')} />
      </Field>

      {editing && (
        <Field label="Status">
          <select className="select" value={form.status} onChange={set('status')}>
            <option value="active">Active — visible to buyers</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
            <option value="draft">Draft — hidden</option>
          </select>
        </Field>
      )}

      <ErrorNote>{error}</ErrorNote>

      <div className="row wrap">
        <button className="btn btn-primary btn-lg grow" type="submit" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Post listing'}
        </button>
        {editing && (
          <button className="btn btn-danger" type="button" onClick={remove}>
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

export default function SellForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { user, loading: authLoading } = useAuth();
  const meta = useAsync(() => api.categories());
  const existing = useAsync(
    () => (id ? api.listing(id) : Promise.resolve({ listing: null })),
    [id || '']
  );

  if (authLoading) return <Spinner />;
  if (!user) {
    return (
      <div className="container section auth-shell card card-pad stack">
        <h2>Sign in to sell</h2>
        <p className="muted">Create a free account to post your first item — it takes a minute.</p>
        <Link to="/account" className="btn btn-primary">
          Sign in or register
        </Link>
      </div>
    );
  }
  if (meta.loading || existing.loading) return <Spinner />;
  if (existing.error) {
    return (
      <div className="container section">
        <EmptyState icon="🚫" title="Listing unavailable">
          {existing.error}
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container section" style={{ maxWidth: 720 }}>
      <h1>{editing ? 'Edit listing' : 'Sell an item'}</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        Clear photos and an honest description sell faster than anything else.
      </p>
      <Editor
        key={id || 'new'}
        listing={existing.data?.listing || null}
        user={user}
        categories={meta.data?.categories || []}
        conditions={meta.data?.conditions || []}
      />
    </div>
  );
}
