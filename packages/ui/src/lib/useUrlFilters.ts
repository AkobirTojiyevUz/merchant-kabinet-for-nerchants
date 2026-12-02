import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

type FilterValue = string | number | undefined;

/**
 * Keeps list filters in the query string so a filtered view can be shared
 * by link and survives a reload. Changing any filter resets the page.
 */
export function useUrlFilters<T extends Record<string, FilterValue>>(defaults: T) {
  const [params, setParams] = useSearchParams();

  const filters = useMemo(() => {
    const next: Record<string, FilterValue> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const raw = params.get(key);
      if (raw === null) continue;
      next[key] = typeof defaults[key] === 'number' ? Number(raw) : raw;
    }
    return next as T;
    // `defaults` is expected to be a module-level constant
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const update = useCallback(
    (patch: Partial<T>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries({ page: undefined, ...patch })) {
            if (value === undefined || value === '' || value === defaults[key]) next.delete(key);
            else next.set(key, String(value));
          }
          return next;
        },
        { replace: true },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setParams],
  );

  return [filters, update] as const;
}
