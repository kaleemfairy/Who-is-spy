import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { FavoritesContext, useAuth } from './contexts';

const EMPTY = new Set();

export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState({ owner: null, ids: EMPTY });

  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    api
      .favorites()
      .then(({ listings }) => live && setSaved({ owner: user.id, ids: new Set(listings.map((l) => l.id)) }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [user]);

  // Anything loaded for a different account (or before sign-in) is ignored.
  const ids = user && saved.owner === user.id ? saved.ids : EMPTY;

  const toggle = useCallback(
    async (listing) => {
      if (!user) return { needsAuth: true };
      const wasSaved = ids.has(listing.id);
      const next = new Set(ids);
      if (wasSaved) next.delete(listing.id);
      else next.add(listing.id);
      setSaved({ owner: user.id, ids: next });

      try {
        await (wasSaved ? api.removeFavorite(listing.id) : api.addFavorite(listing.id));
      } catch {
        setSaved({ owner: user.id, ids });
      }
      return { needsAuth: false };
    },
    [ids, user]
  );

  const value = useMemo(
    () => ({ ids, count: ids.size, has: (id) => ids.has(id), toggle }),
    [ids, toggle]
  );
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}
