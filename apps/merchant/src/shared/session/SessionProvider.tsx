import { useQuery, useQueryClient } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { http, lastMerchant, merchantPath, tokens } from '@/shared/api';
import type { Me, MerchantContext } from '@/shared/types/domain';
import { accessFor } from './access';
import { SessionContext, sessionKeys, type SessionValue } from './useSession';

const fetchMe = () => unwrap(http.get<Me>('/me'));
const fetchContext = (merchantId: string) =>
  unwrap(http.get<MerchantContext>(merchantPath(merchantId, '/context')));

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState(() => !!tokens.get());
  const [preferred, setPreferred] = useState(lastMerchant.get);

  const meQuery = useQuery({
    queryKey: sessionKeys.me,
    queryFn: fetchMe,
    enabled: hasToken,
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
    setHasToken(false);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => tokens.onExpire(reset), [reset]);

  const status: SessionValue['status'] =
    !hasToken || meQuery.isError ? 'anonymous' : me ? 'authenticated' : 'checking';

  const value = useMemo<SessionValue>(
    () => ({
      status,
      me,
      membership,
      merchantId,
      merchant: contextQuery.data ?? null,
      access: accessFor(membership),
      signIn(token) {
        tokens.set(token);
        setHasToken(true);
        void queryClient.invalidateQueries({ queryKey: sessionKeys.me });
      },
      async signOut() {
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
