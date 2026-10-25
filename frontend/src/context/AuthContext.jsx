import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      localStorage.removeItem('user');
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(false);

  const isAuthenticated = !!token;

  function saveAuth(userData, jwt) {
    setUser(userData);
    setToken(jwt);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', jwt);
    if (jwt) {
      api.defaults.headers.common['Authorization'] = `Bearer ${jwt}`;
    }
  }

  function clearAuth() {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }

  // Refresh user profile from backend on mount or when token is present
  const refreshProfile = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) return null;

    try {
      const res = await api.get('/auth/profile');
      if (res.data?.success && res.data.data) {
        const freshUser = res.data.data;
        setUser(freshUser);
        localStorage.setItem('user', JSON.stringify(freshUser));
        return freshUser;
      }
    } catch (err) {
      if (err.response?.status === 401) {
        clearAuth();
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, [token, refreshProfile]);

  /**
   * Register a new user.
   * Returns { data: { user, verification_required } }
   * When verification_required is true, no JWT is issued — caller must show
   * a "check your email" screen instead of navigating to the dashboard.
   */
  async function signup(name, email, password) {
    setLoading(true);
    try {
      const res = await api.post('/auth/signup', { name, email, password });
      const { user: newUser, verification_required, token: jwt } = res.data.data;

      if (!verification_required && jwt) {
        saveAuth(newUser, jwt);
      }
      return res.data;
    } finally {
      setLoading(false);
    }
  }

  async function login(email, password) {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      saveAuth(res.data.data.user, res.data.data.token);
      return res.data;
    } finally {
      setLoading(false);
    }
  }

  /**
   * Update permitted profile fields (e.g. name).
   */
  async function updateProfile(fields) {
    setLoading(true);
    try {
      const res = await api.put('/auth/profile', fields);
      if (res.data?.success && res.data.data) {
        const updated = res.data.data;
        setUser((prev) => {
          const merged = { ...prev, ...updated };
          localStorage.setItem('user', JSON.stringify(merged));
          return merged;
        });
        return res.data;
      }
      return res.data;
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearAuth();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        loading,
        signup,
        login,
        logout,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
