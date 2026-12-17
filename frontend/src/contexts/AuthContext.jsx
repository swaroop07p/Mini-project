import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, publicApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = sessionStorage.getItem('qis_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => sessionStorage.getItem('qis_token'));
  const [loading, setLoading] = useState(Boolean(sessionStorage.getItem('qis_token')));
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
    sessionStorage.removeItem('qis_token');
    sessionStorage.removeItem('qis_user');
    setToken(null);
    setUser(null);
  }, []);

  // Validate stored token with backend on startup
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .getProfile()
      .then((profile) => {
        setUser(profile);
        sessionStorage.setItem('qis_user', JSON.stringify(profile));
      })
      .catch(() => {
        clearSession();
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
    sessionStorage.setItem('qis_token', authData.access_token);
    sessionStorage.setItem('qis_user', JSON.stringify(profile));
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
