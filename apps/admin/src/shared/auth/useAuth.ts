import { createContext, use } from 'react';
import type { CurrentUser, LoginPayload } from '@/features/auth/api';
import type { Permission } from './permissions';

export interface AuthContextValue {
  status: 'checking' | 'anonymous' | 'authenticated';
  user: CurrentUser | null;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  can: (permission: Permission) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
