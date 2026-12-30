import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    let active = true;
    api.get('/auth/me')
      .then(({ data }) => {
        if (active) setUser(data);
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [logout]);

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', data.token);
      const profile = { _id: data._id, name: data.name, email: data.email, role: data.role };
      setUser(profile);
      return profile;
    } catch (err) {
      if (!err.response) {
        throw new Error('Unable to reach the server. Please check your connection and try again.');
      }
      throw new Error(err.response?.data?.message || 'Invalid email or password');
    }
  };

  const register = async ({ name, email, password }) => {
    try {
      const { data } = await api.post('/auth/register', { name, email, password });
      localStorage.setItem('token', data.token);
      const profile = { _id: data._id, name: data.name, email: data.email, role: data.role };
      setUser(profile);
      return profile;
    } catch (err) {
      if (!err.response) {
        throw new Error('Unable to reach the server. Please check your connection and try again.');
      }
      throw new Error(err.response?.data?.message || 'Registration failed');
    }
  };

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/auth/me');
    setUser(data);
    return data;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
