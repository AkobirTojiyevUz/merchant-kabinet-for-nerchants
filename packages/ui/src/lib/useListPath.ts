import { useState } from 'react';
import { useLocation } from 'react-router';

interface ListState {
  from: string;
}

/** Link state for a row that opens a detail page: remembers the list as it is now (filters, page). */
export function useListState(): ListState {
  const { pathname, search } = useLocation();
  return { from: pathname + search };
}

/**
 * Where a detail page returns to, by «back» and once its action is confirmed: the list as it was left,
 * or the plain list when the page was opened from somewhere else.
 */
export function useListPath(list: string): string {
  const state = useLocation().state as Partial<ListState> | null;
  // read once: a tab or filter change on the detail page replaces the history entry and drops its state
  const [path] = useState(() => {
    const from = state?.from;
    return from === list || from?.startsWith(`${list}?`) ? from : list;
  });
  return path;
}
