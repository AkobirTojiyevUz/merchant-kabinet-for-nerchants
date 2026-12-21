import { MutationCache, QueryClient } from '@tanstack/react-query';
import i18n from 'i18next';
import { feedback } from '../lib/feedback';
import { ApiError } from './http';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { silent?: boolean };
  }
}

/**
 * Text for an error. A known code gets the app's own text (`errors:<CODE>` — the tag without its
 * `<service>.` prefix, values from `params`); otherwise the server's translated message, then a
 * generic one. Server faults carry the correlation id so the user can quote it to support.
 * `values` fill what only the caller knows.
 */
export function describeError(error: unknown, values?: Record<string, unknown>) {
  if (!(error instanceof ApiError)) return i18n.t('ui:state.unexpected');
  if (error.tag === 'network_error') return i18n.t('ui:state.networkError');

  const key = `errors:${error.tag.slice(error.tag.lastIndexOf('.') + 1)}`;
  // `params.reason` picks a more precise text (`<CODE>_<reason>`) when the app has one
  const context = typeof error.params.reason === 'string' ? error.params.reason : undefined;
  if (error.tag && i18n.exists(key))
    return i18n.t(key, { ...error.params, ...values, context, defaultValue: '' });

  // The admin BFF translates its messages from the error dictionary: a specific one beats a generic line.
  const generic = /\.(FORBIDDEN|UNAUTHORIZED|RATE_LIMITED|UNAVAILABLE)$/.test(error.tag);
  const text =
    error.message && !generic && error.status < 500
      ? error.message
      : error.status === 403
        ? i18n.t('ui:state.forbidden')
        : error.status === 429
          ? i18n.t('ui:state.rateLimited')
          : error.status === 503
            ? i18n.t('ui:state.unavailable')
            : error.message || i18n.t('ui:state.unexpected');
  return error.status >= 500 && error.correlationId
    ? `${text} ${i18n.t('ui:state.correlation', { id: error.correlationId })}`
    : text;
}

/** Shared defaults: retry only what the server marks retryable, global error toast for mutations. */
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
          count < 2 &&
          (!(error instanceof ApiError) ||
            error.tag === 'network_error' ||
            (error.retryable && error.status !== 503)),
      },
    },
  });
}
