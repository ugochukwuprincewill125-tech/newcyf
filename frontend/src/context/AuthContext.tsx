import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/auth.service';
import { getAccessToken, getRefreshToken } from '../services/api';
import type { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  isContentEditor: boolean;
  isLeader: boolean;
  isPastoral: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    email: string;
    first_name: string;
    last_name: string;
    password: string;
    family_slug?: string;
    phone?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  setUserDirect: (user: AuthUser | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    // Avoid noisy 401s on first load when there is no session.
    if (!getAccessToken() && !getRefreshToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authService.me();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await authService.login({ email, password });
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    email: string;
    first_name: string;
    last_name: string;
    password: string;
    family_slug?: string;
    phone?: string;
  }) => {
    const res = await authService.register(payload);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const role = user?.role || 'visitor';
  const isAdmin = role === 'admin' || role === 'super_admin';
  const isContentEditor = isAdmin || role === 'content_manager';
  const isPastoral = isAdmin || role === 'pastoral_leader';
  const isLeader = isPastoral || role === 'family_leader';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        isContentEditor,
        isLeader,
        isPastoral,
        refreshUser,
        login,
        register,
        logout,
        setUserDirect: setUser,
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
