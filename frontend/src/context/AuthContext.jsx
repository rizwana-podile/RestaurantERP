import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const DEMO_USERS = {
  'Super Admin': { email: 'admin@restaurant.com', password: 'password123', name: 'Alexander Wright', role: 'Super Admin' },
  'Restaurant Manager': { email: 'manager@restaurant.com', password: 'password123', name: 'Elena Rostova', role: 'Restaurant Manager' },
  'Cashier': { email: 'cashier@restaurant.com', password: 'password123', name: 'Marcus Chen', role: 'Cashier' },
  'Waiter': { email: 'waiter@restaurant.com', password: 'password123', name: 'Sophia Miller', role: 'Waiter' },
  'Chef': { email: 'chef@restaurant.com', password: 'password123', name: 'Chef Antonio Rossi', role: 'Chef' },
  'Inventory Manager': { email: 'inventory@restaurant.com', password: 'password123', name: 'David Kumar', role: 'Inventory Manager' },
  'Accountant': { email: 'accountant@restaurant.com', password: 'password123', name: 'Rachel Green', role: 'Accountant' },
  'HR/Staff Manager': { email: 'hr@restaurant.com', password: 'password123', name: 'Hannah Abbott', role: 'HR/Staff Manager' }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const safeGetStorage = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const safeParseUser = (raw) => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };
  const [token, setToken] = useState(() => safeGetStorage('erp_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = safeGetStorage('erp_token');
      const parsedUser = safeParseUser(safeGetStorage('erp_user'));

      if (storedToken && parsedUser) {
        setToken(storedToken);
        setUser(parsedUser);
        try {
          const res = await api.get('/auth/me');
          if (res.data.success) {
            setUser(res.data.user);
            localStorage.setItem('erp_user', JSON.stringify(res.data.user));
          }
        } catch (err) {
          console.error('Session restoration failed:', err);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      const { token, user } = res.data;
      setToken(token);
      setUser(user);
      localStorage.setItem('erp_token', token);
      localStorage.setItem('erp_user', JSON.stringify(user));
      return { success: true, user };
    }
    return { success: false, message: res.data.message };
  };

  const demoLogin = async (roleName) => {
    const creds = DEMO_USERS[roleName];
    if (!creds) throw new Error(`Role ${roleName} not found`);
    return await login(creds.email, creds.password);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('erp_token');
    localStorage.removeItem('erp_user');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('erp_user', JSON.stringify(updatedUser));
  };

  const hasRole = (...allowedRoles) => {
    if (!user) return false;
    if (user.role === 'Super Admin') return true;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, demoLogin, logout, updateUser, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
