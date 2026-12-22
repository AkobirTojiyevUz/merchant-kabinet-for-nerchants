import { useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { http, lastMerchant, merchantPath, restoreSession, tokens } from '@/shared/api';
import { taxIdTypeOf } from '@/shared/taxId';
import type { Me, MerchantContext } from '@/shared/types/domain';
import { accessFor } from './access';
import { SessionContext, sessionKeys, type SessionValue } from './useSession';

const fetchMe = () => unwrap(http.get<Me>('/me'));
const fetchContext = (merchantId: string) =>
  unwrap(http.get<MerchantContext>(merchantPath(merchantId, '/context')));

/**
 * `restoring` — no access token in this tab yet, but the HttpOnly refresh cookie may still hold
 * a session (new tab, reopened browser): it is traded for a token before anything is shown.
 */
type TokenState = 'restoring' | 'present' | 'absent';

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [tokenState, setTokenState] = useState<TokenState>(() => (tokens.get() ? 'present' : 'restoring'));
  const [preferred, setPreferred] = useState(lastMerchant.get);

  useEffect(() => {
    if (tokenState !== 'restoring') return;
    let alive = true;
    void restoreSession().then((token) => {
      if (alive) setTokenState(token ? 'present' : 'absent');
    });
    return () => {
      alive = false;
    };
  }, [tokenState]);

  const meQuery = useQuery({
    queryKey: sessionKeys.me,
    queryFn: fetchMe,
    enabled: tokenState === 'present',
    staleTime: Infinity,
  });
  const me = meQuery.data ?? null;

  const membership = useMemo(() => {
    if (!me) return null;
    return me.memberships.find((m) => m.merchantId === preferred) ?? me.memberships[0] ?? null;
  }, [me, preferred]);
  const merchantId = membership?.merchantId ?? null;

  const contextQuery = useQuery({
    queryKey: sessionKeys.context(merchantId),
    queryFn: () => fetchContext(merchantId!),
    enabled: !!merchantId,
    refetchInterval: 60_000,
  });

  const reset = useCallback(() => {
    setTokenState('absent');
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => tokens.onExpire(reset), [reset]);

  // `X-Roles-Version` changes when the owner edits roles or access: re-read who this user is and may do
  useEffect(() => {
    let known: string | null = null;
    const id = http.interceptors.response.use((response) => {
      const version = response.headers['x-roles-version'] as string | undefined;
      if (version && known && version !== known) {
        void queryClient.invalidateQueries({ queryKey: sessionKeys.me });
        void queryClient.invalidateQueries({ queryKey: sessionKeys.context(null).slice(0, 1) });
      }
      if (version) known = version;
      return response;
    });
    return () => http.interceptors.response.eject(id);
  }, [queryClient]);

  const status: SessionValue['status'] =
    tokenState === 'absent' || meQuery.isError ? 'anonymous' : me ? 'authenticated' : 'checking';

  const value = useMemo<SessionValue>(
    () => ({
      status,
      me,
      membership,
      merchantId,
      merchant: contextQuery.data ?? null,
      taxIdType: taxIdTypeOf(contextQuery.data?.taxIdType ?? membership?.taxIdType, membership?.inn),
      access: accessFor(membership),
      signIn(token) {
        tokens.set(token);
        setTokenState('present');
        void queryClient.invalidateQueries({ queryKey: sessionKeys.me });
      },
      async signOut() {
        // Ends the session on the server and drops the refresh cookie; silent if it is already gone.
        await http.post('/auth/logout').catch(() => undefined);
        tokens.clear();
        reset();
      },
      switchMerchant(id) {
        lastMerchant.set(id);
        setPreferred(id);
      },
      refreshContext: () => queryClient.invalidateQueries({ queryKey: sessionKeys.context(merchantId) }),
    }),
    [status, me, membership, merchantId, contextQuery.data, queryClient, reset],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}
