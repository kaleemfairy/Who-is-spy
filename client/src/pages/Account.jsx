import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/contexts';
import { api } from '../lib/api';
import { ErrorNote, Field, Initials } from '../components/Bits';
import { monthYear } from '../lib/format';

function AuthForms() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', location: '', phone: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await (mode === 'login'
        ? login({ email: form.email, password: form.password })
        : register(form));
      navigate('/');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell card card-pad">
      <div className="tabs">
        <button className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')} type="button">
          Sign in
        </button>
        <button
          className={mode === 'register' ? 'on' : ''}
          onClick={() => setMode('register')}
          type="button"
        >
          Create account
        </button>
      </div>

      <form className="stack" onSubmit={submit}>
        {mode === 'register' && (
          <Field label="Your name">
            <input className="input" value={form.name} onChange={set('name')} required />
          </Field>
        )}
        <Field label="Email">
          <input
            className="input"
            type="email"
            value={form.email}
            onChange={set('email')}
            required
            autoComplete="email"
          />
        </Field>
        <Field label="Password" hint={mode === 'register' ? 'At least 8 characters.' : undefined}>
          <input
            className="input"
            type="password"
            value={form.password}
            onChange={set('password')}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </Field>
        {mode === 'register' && (
          <div className="field-row">
            <Field label="City">
              <input className="input" value={form.location} onChange={set('location')} />
            </Field>
            <Field label="Phone (optional)">
              <input className="input" value={form.phone} onChange={set('phone')} />
            </Field>
          </div>
        )}
        <ErrorNote>{error}</ErrorNote>
        <button className="btn btn-primary btn-block btn-lg" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create my account'}
        </button>
      </form>

      <p className="faint center" style={{ marginTop: 14 }}>
        Demo account: amina@example.com / password123
      </p>
    </div>
  );
}

function Profile() {
  const { user, setUser, logout, shopSlug } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    location: user.location || '',
    phone: user.phone || '',
  });
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    setStatus(null);
    setError(null);
    try {
      const { user: updated } = await api.updateProfile(form);
      setUser(updated);
      setStatus('Profile saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-shell stack">
      <div className="card card-pad stack">
        <div className="row">
          <Initials name={user.name} />
          <div>
            <h2>{user.name}</h2>
            <p className="faint">
              {user.email} · member since {monthYear(user.createdAt)}
            </p>
          </div>
        </div>
        <form className="stack" onSubmit={save}>
          <Field label="Name">
            <input className="input" value={form.name} onChange={set('name')} required />
          </Field>
          <div className="field-row">
            <Field label="City">
              <input className="input" value={form.location} onChange={set('location')} />
            </Field>
            <Field label="Phone" hint="Shown to buyers who message you.">
              <input className="input" value={form.phone} onChange={set('phone')} />
            </Field>
          </div>
          {status && <div className="alert alert-success">{status}</div>}
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary" type="submit">
            Save changes
          </button>
        </form>
      </div>

      <div className="card card-pad stack">
        <h3>Your selling</h3>
        <Link to="/dashboard" className="btn btn-outline btn-block">
          📊 Dashboard
        </Link>
        <Link to={shopSlug ? `/shop/edit` : '/shop/new'} className="btn btn-outline btn-block">
          🏬 {shopSlug ? 'Edit my shop' : 'Open a shop'}
        </Link>
        <button
          type="button"
          className="btn btn-danger btn-block"
          onClick={() => {
            logout();
            navigate('/');
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export default function Account() {
  const { user, loading } = useAuth();
  if (loading) return <div className="empty">Loading…</div>;
  return <div className="container">{user ? <Profile /> : <AuthForms />}</div>;
}
