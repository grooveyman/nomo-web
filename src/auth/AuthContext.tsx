import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api, setToken, setUnauthorizedHandler } from '../api/client';
import type { LoginResult, Role, User } from '../api/types';

interface AuthValue {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

function readUser(): User | null {
  try {
    return JSON.parse(sessionStorage.getItem('nomo_user') ?? 'null');
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(readUser);

  async function login(email: string, password: string) {
    const res = await api<LoginResult>('/v1/auth/login', { method: 'POST', json: { email, password } });
    setToken(res.token);
    sessionStorage.setItem('nomo_user', JSON.stringify(res.user));
    queryClient.clear();
    setUser(res.user);
  }

  const logout = useCallback(() => {
    setToken(null);
    sessionStorage.removeItem('nomo_user');
    setUser(null);
    queryClient.clear();
    navigate('/login');
  }, [navigate, queryClient]);

  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  const hasRole = (...roles: Role[]) => !!user && roles.includes(user.role);

  return <AuthContext.Provider value={{ user, login, logout, hasRole }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
