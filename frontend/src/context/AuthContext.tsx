import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';

export interface User {
  id: number;
  email: string;
  full_name?: string;
  is_active: boolean;
  is_superuser: boolean;
  is_guest?: boolean;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  resetSession: () => Promise<void>;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('rea_session_user') || localStorage.getItem('cherrygold_user');
    if (saved) {
      try { return JSON.parse(saved); } catch { return null; }
    }
    return null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('rea_session_token') || localStorage.getItem('cherrygold_token');
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('cherrygold_theme') || localStorage.getItem('luwai_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Auto-provision unique anonymous guest session if no token is found
  const initGuestSession = useCallback(async () => {
    try {
      const res = await api.createGuestSession();
      if (res && res.access_token) {
        setToken(res.access_token);
        setUser(res.user);
        localStorage.setItem('rea_session_token', res.access_token);
        localStorage.setItem('rea_session_user', JSON.stringify(res.user));
      }
    } catch (err) {
      console.warn('Could not initialize guest session:', err);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      initGuestSession();
    }
  }, [token, initGuestSession]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('cherrygold_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const login = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('rea_session_token', newToken);
    localStorage.setItem('rea_session_user', JSON.stringify(newUser));
  };

  const logout = () => {
    localStorage.removeItem('rea_session_token');
    localStorage.removeItem('rea_session_user');
    localStorage.removeItem('cherrygold_token');
    localStorage.removeItem('cherrygold_user');
    setToken(null);
    setUser(null);
    initGuestSession();
  };

  const resetSession = async () => {
    try {
      if (token) {
        await api.revokeSession();
      }
    } catch (err) {
      console.warn('Session revocation notice:', err);
    }
    logout();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        isGuest: user?.is_guest ?? true,
        login,
        logout,
        resetSession,
        theme,
        toggleTheme
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
