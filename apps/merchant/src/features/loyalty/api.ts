import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { PromoList } from './types';

export const loyaltyApi = {
  promos: (m: string) => unwrap(http.get<PromoList>(merchantPath(m, '/promos'))),
  join: (m: string, id: string) => unwrap(http.post<void>(merchantPath(m, `/promos/${id}/join`))),
  leave: (m: string, id: string) => unwrap(http.post<void>(merchantPath(m, `/promos/${id}/leave`))),
};

export const loyaltyKeys = {
  promos: (m: string) => ['loyalty', m, 'promos'] as const,
};

export const loyaltyQueries = {
  promos: (m: string) =>
    queryOptions({ queryKey: loyaltyKeys.promos(m), queryFn: () => loyaltyApi.promos(m) }),
};
