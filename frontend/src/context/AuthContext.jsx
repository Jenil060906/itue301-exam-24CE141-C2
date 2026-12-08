import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'swiftparcel_auth';
const EMPTY_AUTH = { customer: null, token: null, role: null };

function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

// Restore the session after a page refresh, unless the JWT has expired
function loadSavedAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.token && !isTokenExpired(saved.token)) return saved;
  } catch {
    // ignore corrupted storage
  }
  localStorage.removeItem(STORAGE_KEY);
  return EMPTY_AUTH;
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadSavedAuth);

  const login = useCallback(({ token, customer }) => {
    const next = { customer, token, role: customer.role };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth(EMPTY_AUTH);
  }, []);

  return <AuthContext.Provider value={{ ...auth, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
