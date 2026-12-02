import { Navigate } from 'react-router';
import { SECTIONS } from '@/app/sections';
import { useAuth } from '@/shared/auth/useAuth';
import { ErrorScreen } from '@uzcard/ui';

export function HomeRedirect() {
  const { can } = useAuth();
  const first = SECTIONS.find((s) => can(s.permission));
  return first ? <Navigate to={first.path} replace /> : <ErrorScreen kind="forbidden" />;
}
