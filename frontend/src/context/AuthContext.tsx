import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { ApiService } from '../services/api';

interface DemoCreds {
  email?: string;
  password?: string;
}

const DEMO_CREDENTIALS: Record<Role, DemoCreds> = {
  administrator: {
    email: import.meta.env.VITE_DEMO_ADMIN_EMAIL,
    password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD,
  },
  manager: {
    email: import.meta.env.VITE_DEMO_MANAGER_EMAIL,
    password: import.meta.env.VITE_DEMO_MANAGER_PASSWORD,
  },
  user: {
    email: import.meta.env.VITE_DEMO_USER_EMAIL,
    password: import.meta.env.VITE_DEMO_USER_PASSWORD,
  },
};

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  demoEnabled: boolean;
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

  const demoEnabled = Object.values(DEMO_CREDENTIALS).some((c) => Boolean(c.email && c.password));

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('sfc_auth_token');
      if (storedToken) {
        try {
          const userData = await ApiService.getMe();
          setUser(userData);
          setToken(storedToken);
        } catch {
          localStorage.removeItem('sfc_auth_token');
          setToken(null);
          setUser(null);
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
      try {
        const me = await ApiService.getMe();
        setUser(me);
      } catch {
        setUser({
          id: res.user_id,
          name: res.name,
          email: res.email,
          role: res.role as Role,
          storage_limit_bytes: 100 * 1024 * 1024 * 1024,
          is_active: true,
          created_at: new Date().toISOString(),
        });
      }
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
    const c = DEMO_CREDENTIALS[targetRole];
    if (!c?.email || !c?.password) {
      throw new Error(`Demo credentials for "${targetRole}" are not configured. Please sign in with your email and password.`);
    }
    await login(c.email, c.password);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        demoEnabled,
        login,
        register,
        logout,
        switchDemoAccount,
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
