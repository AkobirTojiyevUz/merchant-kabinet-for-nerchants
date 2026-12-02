import { MutationCache, QueryClient } from '@tanstack/react-query';
import i18n from 'i18next';
import { feedback } from '../lib/feedback';
import { ApiError } from './http';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { silent?: boolean };
  }
}

export function describeError(error: unknown) {
  if (!(error instanceof ApiError)) return i18n.t('ui:state.unexpected');
  if (error.code === 'network_error') return i18n.t('ui:state.networkError');
  if (error.status === 403) return i18n.t('ui:state.forbidden');
  return error.message || i18n.t('ui:state.unexpected');
}

/** Shared defaults: no retry on 4xx, global error toast for mutations (opt out with `meta.silent`). */
export function createQueryClient() {
  return new QueryClient({
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => {
        if (!mutation.meta?.silent) feedback.error(describeError(error));
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (count, error) =>
          !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      },
    },
  });
}
