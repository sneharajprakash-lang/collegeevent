import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data?.data?.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const registerStudent = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const loggedInUser = res.data?.data?.user;
    setUser(loggedInUser);
    return loggedInUser;
  };

  const loginStudent = async (payload) => {
    const res = await api.post('/auth/login', payload);
    const loggedInUser = res.data?.data?.user;
    setUser(loggedInUser);
    return loggedInUser;
  };

  const loginAdmin = async (payload) => {
    const res = await api.post('/auth/admin/login', payload);
    const loggedInUser = res.data?.data?.user;
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        refreshUser,
        registerStudent,
        loginStudent,
        loginAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
