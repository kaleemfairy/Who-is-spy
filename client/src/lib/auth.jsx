import { useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from './api';
import { AuthContext } from './contexts';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [shopSlug, setShopSlug] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api
      .me()
      .then(({ user, shopSlug }) => {
        setUser(user);
        setShopSlug(shopSlug);
      })
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => {
    const adopt = ({ token, user }) => {
      setToken(token);
      setUser(user);
      return api.me().then(({ shopSlug }) => setShopSlug(shopSlug));
    };
    return {
      user,
      shopSlug,
      loading,
      setShopSlug,
      setUser,
      login: (body) => api.login(body).then(adopt),
      register: (body) => api.register(body).then(adopt),
      logout: () => {
        setToken(null);
        setUser(null);
        setShopSlug(null);
      },
    };
  }, [user, shopSlug, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
