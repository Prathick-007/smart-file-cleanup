import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { ApiService } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (name: string, email: string, pass: string, role?: string) => Promise<void>;
  logout: () => void;
  switchDemoAccount: (role: Role) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('sfc_auth_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('sfc_auth_token');
      if (storedToken) {
        try {
          const userData = await ApiService.getMe();
          setUser(userData);
        } catch {
          localStorage.removeItem('sfc_auth_token');
          setToken(null);
          setUser(null);
        }
      } else {
        // Auto-login default admin for instant enterprise demo
        try {
          const res = await ApiService.login({
            email: 'admin@smartcleanup.pro',
            password: 'AdminPass123!'
          });
          localStorage.setItem('sfc_auth_token', res.access_token);
          setToken(res.access_token);
          setUser({
            id: res.user_id,
            name: res.name,
            email: res.email,
            role: res.role as Role,
            storage_limit_bytes: 500 * 1024 * 1024 * 1024,
            is_active: true,
            created_at: new Date().toISOString()
          });
        } catch {
          // Fallback if backend offline
        }
      }
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      const res = await ApiService.login({ email, password: pass });
      localStorage.setItem('sfc_auth_token', res.access_token);
      setToken(res.access_token);
      setUser({
        id: res.user_id,
        name: res.name,
        email: res.email,
        role: res.role as Role,
        storage_limit_bytes: 100 * 1024 * 1024 * 1024,
        is_active: true,
        created_at: new Date().toISOString()
      });
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, pass: string, role: string = 'user') => {
    setIsLoading(true);
    try {
      await ApiService.register({ name, email, password: pass, role });
      await login(email, pass);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('sfc_auth_token');
    setToken(null);
    setUser(null);
  };

  const switchDemoAccount = async (targetRole: Role) => {
    const creds: Record<Role, { email: string; pass: string }> = {
      administrator: { email: 'admin@smartcleanup.pro', pass: 'AdminPass123!' },
      manager: { email: 'manager@smartcleanup.pro', pass: 'ManagerPass123!' },
      user: { email: 'alex@smartcleanup.pro', pass: 'UserPass123!' }
    };
    const c = creds[targetRole];
    await login(c.email, c.pass);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        register,
        logout,
        switchDemoAccount
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
