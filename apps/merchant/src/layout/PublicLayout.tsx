import { LanguageSwitch } from '@uzcard/ui';
import { Flex, Layout } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useMatches } from 'react-router';
import styles from './PublicLayout.module.css';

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
  const actions = useHeaderActions();

  return (
    <Layout className={styles.root}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          <span className={styles.logo} aria-hidden>
            U
          </span>
          <span className={styles.brandName}>{t('app.name')}</span>
        </Link>
        <Flex align="center" gap={8} wrap className={styles.actions}>
          <LanguageSwitch />
          {actions}
        </Flex>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </Layout>
  );
}
