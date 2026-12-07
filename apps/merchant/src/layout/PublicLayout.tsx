import { PublicShell } from '@uzcard/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useMatches } from 'react-router';

/** Routes declare their own header buttons via `handle: { headerActions: <Buttons /> }`. */
export interface PublicRouteHandle {
  headerActions?: ReactNode;
}

function useHeaderActions(): ReactNode {
  const matches = useMatches();
  for (let i = matches.length - 1; i >= 0; i--) {
    const handle = matches[i].handle as PublicRouteHandle | undefined;
    if (handle?.headerActions) return handle.headerActions;
  }
  return null;
}

/** Landing, registration and sign-in pages: light header, centred content. */
export function PublicLayout() {
  const { t } = useTranslation('common');
  return (
    <PublicShell
      title={t('app.name')}
      renderBrand={(brand) => (
        <Link to="/" style={{ color: 'inherit', minWidth: 0 }}>
          {brand}
        </Link>
      )}
      actions={useHeaderActions()}
    >
      <Outlet />
    </PublicShell>
  );
}
