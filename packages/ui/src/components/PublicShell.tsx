import { Card, Typography } from 'antd';
import type { ReactNode } from 'react';
import { BrandMark } from './AppShell';
import { LanguageSwitch } from './LanguageSwitch';
import styles from './PublicShell.module.css';
import { ThemeSwitch } from './ThemeSwitch';

interface ShellProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Wraps the logo, e.g. in a router link to the landing page. */
  renderBrand?: (brand: ReactNode) => ReactNode;
  /** Buttons after the language switch. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Pages before sign-in: light header with the brand and language, content centred below. */
export function PublicShell({ title, subtitle, renderBrand, actions, children }: ShellProps) {
  const brand = <BrandMark title={title} subtitle={subtitle} variant="public" />;
  return (
    <div className={styles.root}>
      <header className={styles.header}>
        {renderBrand ? renderBrand(brand) : brand}
        <div className={styles.actions}>
          <ThemeSwitch />
          <LanguageSwitch />
          {actions}
        </div>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}

interface PanelProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** A link back, shown above the title. */
  back?: ReactNode;
  /** Text under the card, e.g. «Ещё не подключены? …». */
  footer?: ReactNode;
  /** Brand panel beside the card on wide screens. */
  aside?: ReactNode;
  children?: ReactNode;
}

/** The narrow card every sign-in screen uses, centred in the free height of `PublicShell`. */
export function AuthPanel({ title, subtitle, back, footer, aside, children }: PanelProps) {
  const panel = (
    <div className={styles.panelWrap}>
      <Card className={styles.panel}>
        {back && <div className={styles.panelBack}>{back}</div>}
        <Typography.Title level={3} className={styles.panelTitle}>
          {title}
        </Typography.Title>
        {subtitle && (
          <Typography.Paragraph type="secondary" className={styles.panelSubtitle}>
            {subtitle}
          </Typography.Paragraph>
        )}
        {children}
      </Card>
      {footer && <div className={styles.panelFooter}>{footer}</div>}
    </div>
  );
  if (!aside) return panel;
  return (
    <div className={styles.split}>
      <aside className={styles.aside}>{aside}</aside>
      {panel}
    </div>
  );
}
