import { useQuery } from '@tanstack/react-query';
import { useDebounced } from '@uzcard/ui';
import { registrationQueries } from '../api';

/** Debounced live uniqueness check for the trade name or the login. */
export function useAvailability(kind: 'name' | 'login', value: string, valid: boolean) {
  const trimmed = value.trim();
  const debounced = useDebounced(trimmed, 400);
  const query = useQuery({
    ...registrationQueries.availability(kind, debounced),
    enabled: valid && debounced.length > 0,
  });
  const settled = debounced === trimmed && !query.isFetching;

  return {
    checking: valid && !settled,
    available: valid && settled ? query.data?.available : undefined,
  };
}
