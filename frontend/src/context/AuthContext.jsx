import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const stored = () => {
  try { return JSON.parse(localStorage.getItem('medislot-auth')) || {}; } catch { return {}; }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(stored);
  const login = useCallback((payload) => {
    const next = { user: payload.user, token: payload.token, role: payload.user.role };
    localStorage.setItem('medislot-auth', JSON.stringify(next));
    setAuth(next);
  }, []);
  const logout = useCallback(() => { localStorage.removeItem('medislot-auth'); setAuth({}); }, []);
  const value = useMemo(() => ({ user: auth.user || null, token: auth.token || null, role: auth.role || null, login, logout }), [auth, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
