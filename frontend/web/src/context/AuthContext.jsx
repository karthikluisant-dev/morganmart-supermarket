import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('msm_user');
    return raw ? JSON.parse(raw) : null;
  });

  const login = async (email, password) => {
    // Backend: POST /api/auth/login → { token, refreshToken, user: { email, roles[] }, expiresAt }
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('msm_token', data.token);
    localStorage.setItem('msm_refresh_token', data.refreshToken);
    localStorage.setItem('msm_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('msm_token');
    localStorage.removeItem('msm_refresh_token');
    localStorage.removeItem('msm_user');
    setUser(null);
  };

  const isAdmin = user?.roles?.includes('Admin') || user?.roles?.includes('Manager');
  const isRider = user?.roles?.includes('Rider');

  return (
    <AuthContext.Provider value={{ user, login, register, logout, isAdmin, isRider }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
