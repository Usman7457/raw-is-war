import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const verifySession = useCallback(async () => {
    const token = localStorage.getItem('rawiswar_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/admin/me');
      setUser(res.data.data);
    } catch {
      localStorage.removeItem('rawiswar_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const login = async (email, password) => {
    const res = await api.post('/admin/login', { email, password });
    const { token, user: userData } = res.data.data;
    localStorage.setItem('rawiswar_token', token);
    setUser(userData);
    return userData;
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('rawiswar_token')) {
        await api.post('/admin/logout');
      }
    } catch {
      // Clear local session even if token already expired
    } finally {
      localStorage.removeItem('rawiswar_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        verifySession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
