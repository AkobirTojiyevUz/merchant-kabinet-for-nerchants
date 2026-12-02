import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type CurrentUser } from '@/features/auth/api';
import { hasPermission } from './permissions';
import { tokens } from '@/shared/api';
import { AuthContext, type AuthContextValue } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [status, setStatus] = useState<AuthContextValue['status']>(() =>
    tokens.get() ? 'checking' : 'anonymous',
  );

  const reset = useCallback(() => {
    setUser(null);
    setStatus('anonymous');
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => tokens.onExpire(reset), [reset]);

  useEffect(() => {
    if (status !== 'checking') return;
    authApi
      .me()
      .then((me) => {
        setUser(me);
        setStatus('authenticated');
      })
      .catch(reset);
  }, [status, reset]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      async login(payload) {
        const { token, user: me } = await authApi.login(payload);
        tokens.set(token);
        setUser(me);
        setStatus('authenticated');
      },
      async logout() {
        await authApi.logout().catch(() => undefined);
        tokens.clear();
        reset();
      },
      can: (permission) => hasPermission(user?.role, permission),
    }),
    [status, user, reset],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
