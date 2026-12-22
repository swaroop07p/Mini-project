import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, publicApi } from '../services/api';

const AuthContext = createContext(null);

function isTokenLocallyExpired(jwtToken) {
  try {
    const parts = jwtToken.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const stored = localStorage.getItem('qis_token');
    if (stored && isTokenLocallyExpired(stored)) {
      localStorage.removeItem('qis_token');
      localStorage.removeItem('qis_user');
      return null;
    }
    return stored;
  });

  const [user, setUser] = useState(() => {
    try {
      const storedToken = localStorage.getItem('qis_token');
      if (!storedToken) return null;
      const raw = localStorage.getItem('qis_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('qis_token') && !user));
  const [capabilities, setCapabilities] = useState(null);

  // Fetch public capabilities once on mount
  useEffect(() => {
    publicApi
      .getCapabilities()
      .then((data) => setCapabilities(data))
      .catch(() => {
        // Handled cleanly in UI if backend is offline
      });
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('qis_token');
    localStorage.removeItem('qis_user');
    sessionStorage.removeItem('qis_token');
    sessionStorage.removeItem('qis_user');
    setToken(null);
    setUser(null);
    window.dispatchEvent(new CustomEvent('qis:session-cleared'));
  }, []);

  // Validate stored token with backend on startup (keeps user logged in across tab closes)
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (isTokenLocallyExpired(token)) {
      clearSession();
      setLoading(false);
      return;
    }
    authApi
      .getProfile()
      .then((profile) => {
        setUser(profile);
        localStorage.setItem('qis_user', JSON.stringify(profile));
      })
      .catch((err) => {
        // Clear session only if token is actually rejected (401/403), not on transient network blips
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          clearSession();
        }
      })
      .finally(() => setLoading(false));
  }, [token, clearSession]);

  // Listen for 401 unauthorized events from Axios interceptor
  useEffect(() => {
    const onUnauth = () => clearSession();
    window.addEventListener('qis:unauthorized', onUnauth);
    return () => window.removeEventListener('qis:unauthorized', onUnauth);
  }, [clearSession]);

  const saveSession = (authData) => {
    const profile = {
      id: authData.user_id,
      name: authData.name,
      email: authData.email,
      role: authData.role,
    };
    localStorage.setItem('qis_token', authData.access_token);
    localStorage.setItem('qis_user', JSON.stringify(profile));
    setToken(authData.access_token);
    setUser(profile);
    return profile;
  };

  const login = async (email, password) => {
    const data = await authApi.login({ email, password });
    return saveSession(data);
  };

  const signup = async (name, email, password, role = 'teacher') => {
    const data = await authApi.signup({ name, email, password, role });
    return saveSession(data);
  };

  const logout = async () => {
    try {
      if (token) await authApi.logout();
    } catch {
      // Ignore logout API error and clear local session
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        loading,
        capabilities,
        login,
        signup,
        logout,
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
