import React, { createContext, useContext, useState, useEffect } from 'react';

export interface User {
  id: number;
  email: string;
  full_name?: string;
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_STUDIO_USER: User = {
  id: 1,
  email: 'designer@cherrygoldinteriors.com',
  full_name: 'Studio Designer',
  is_active: true,
  is_superuser: true,
  created_at: new Date().toISOString()
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('cherrygold_user') || localStorage.getItem('luwai_user');
    return saved ? JSON.parse(saved) : DEFAULT_STUDIO_USER;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('cherrygold_token') || localStorage.getItem('luwai_token') || 'guest_token';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('cherrygold_theme') || localStorage.getItem('luwai_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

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
    localStorage.setItem('cherrygold_token', newToken);
    localStorage.setItem('cherrygold_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('cherrygold_token');
    localStorage.removeItem('cherrygold_user');
    localStorage.removeItem('luwai_token');
    localStorage.removeItem('luwai_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || DEFAULT_STUDIO_USER,
        token: token || 'guest_token',
        isAuthenticated: true,
        login,
        logout,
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
