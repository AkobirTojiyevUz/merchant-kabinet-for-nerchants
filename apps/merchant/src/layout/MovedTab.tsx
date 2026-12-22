import { Navigate, useSearchParams } from 'react-router';
import { cabinetPath, type SectionKey } from '@/app/sections';

/** Redirects `documents?offer=1` to `offers?offer=1`; the rest of the query string is kept. */
export function MovedTab({ tabs }: { tabs: Record<string, SectionKey> }) {
  const [params] = useSearchParams();
  const rest = new URLSearchParams(params);
  rest.delete('tab');
  const section = tabs[params.get('tab') ?? ''] ?? Object.values(tabs)[0];
  return <Navigate to={{ pathname: cabinetPath(section), search: rest.toString() }} replace />;
}
