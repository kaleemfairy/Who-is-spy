// Where the API lives. Set VITE_SERVER_URL when the API is deployed separately
// from the client. Left unset, a dev build talks to the local server and a
// production build uses the origin it was served from — which is what the
// single-service deployment (SERVE_CLIENT=true) needs.
const BASE =
  import.meta.env.VITE_SERVER_URL?.trim() || (import.meta.env.DEV ? 'http://localhost:4000' : '');

const TOKEN_KEY = 'marketplace.token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

/** Absolute URL for an image path returned by the API. */
export const assetUrl = (url) =>
  !url || url.startsWith('http') || url.startsWith('/placeholder/') ? url : `${BASE}${url}`;

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.authorization = `Bearer ${token}`;
  if (body) headers['content-type'] = 'application/json';

  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: form || (body ? JSON.stringify(body) : undefined),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Something went wrong. Try again.');
  return payload;
}

const query = (params = {}) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value !== null && value !== undefined && value !== false) {
      search.set(key, value);
    }
  }
  const string = search.toString();
  return string ? `?${string}` : '';
};

export const api = {
  config: () => request('/config'),
  home: () => request('/home'),
  categories: () => request('/categories'),

  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),
  updateProfile: (body) => request('/auth/me', { method: 'PATCH', body }),

  listings: (params) => request(`/listings${query(params)}`),
  listing: (id) => request(`/listings/${id}`),
  createListing: (body) => request('/listings', { method: 'POST', body }),
  updateListing: (id, body) => request(`/listings/${id}`, { method: 'PATCH', body }),
  deleteListing: (id) => request(`/listings/${id}`, { method: 'DELETE' }),
  promoteListing: (id, days) => request(`/listings/${id}/promote`, { method: 'POST', body: { days } }),

  shops: (params) => request(`/shops${query(params)}`),
  shop: (slug) => request(`/shops/${slug}`),
  createShop: (body) => request('/shops', { method: 'POST', body }),
  updateShop: (slug, body) => request(`/shops/${slug}`, { method: 'PATCH', body }),

  favorites: () => request('/favorites'),
  addFavorite: (id) => request(`/favorites/${id}`, { method: 'POST' }),
  removeFavorite: (id) => request(`/favorites/${id}`, { method: 'DELETE' }),

  conversations: () => request('/conversations'),
  conversation: (id) => request(`/conversations/${id}`),
  startConversation: (body) => request('/conversations', { method: 'POST', body }),
  sendMessage: (id, body) => request(`/conversations/${id}/messages`, { method: 'POST', body: { body } }),

  ads: (placement) => request(`/ads${query({ placement })}`),
  myAds: () => request('/ads/mine'),
  createAd: (body) => request('/ads', { method: 'POST', body }),
  deleteAd: (id) => request(`/ads/${id}`, { method: 'DELETE' }),
  clickAd: (id) => request(`/ads/${id}/click`, { method: 'POST' }),

  upload: (files) => {
    const form = new FormData();
    for (const file of files) form.append('images', file);
    return request('/uploads', { method: 'POST', form });
  },
};
