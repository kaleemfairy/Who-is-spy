import { createContext, useContext } from 'react';

// Contexts and their hooks live apart from the providers so the provider files
// export components only — which is what Fast Refresh needs.
export const AuthContext = createContext(null);
export const FavoritesContext = createContext(null);

export const useAuth = () => useContext(AuthContext);
export const useFavorites = () => useContext(FavoritesContext);
