import { ClockCircleOutlined } from '@ant-design/icons';
import { Typography } from 'antd';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PreviewContext } from './comingSoonPreview';

const frame: CSSProperties = {
  position: 'relative',
  borderRadius: 'var(--radius-lg)',
  // `clip`, not `hidden`: the label below stays sticky to the page scroll
  overflow: 'clip',
};

const glass: CSSProperties = {
  position: 'absolute',
  inset: 0,
  zIndex: 2,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 24,
  background: 'color-mix(in srgb, var(--color-surface) 35%, transparent)',
  backdropFilter: 'blur(10px) saturate(160%)',
  WebkitBackdropFilter: 'blur(10px) saturate(160%)',
};

const label: CSSProperties = {
  // centred in the block, yet kept on screen while a long page scrolls
  position: 'sticky',
  top: '30vh',
  bottom: '30vh',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: 6,
  maxWidth: 420,
  padding: '24px 32px',
  textAlign: 'center',
  borderRadius: 20,
  background: 'color-mix(in srgb, var(--color-surface) 60%, transparent)',
  border: '1px solid color-mix(in srgb, var(--color-surface) 80%, transparent)',
  boxShadow: '0 12px 40px rgb(11 26 51 / 12%)',
};

const icon: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: 48,
  height: 48,
  marginBottom: 6,
  borderRadius: '50%',
  fontSize: 22,
  color: 'var(--tone-info-fg)',
  background: 'var(--tone-info-bg)',
};

interface Props {
  /** The real page underneath: shown through frosted glass, not reachable. */
  children: ReactNode;
  /** Defaults to «Скоро» / «Tez kunda». */
  title?: ReactNode;
  /** Defaults to the common «being prepared» line; `null` hides it. */
  description?: ReactNode;
  /** Keeps the label readable when the content underneath is short. */
  minHeight?: number;
}

/** «Скоро» over a section that is not launched yet. */
export function ComingSoon({ children, title, description, minHeight = 360 }: Props) {
  const { t } = useTranslation('common');

  return (
    <section style={{ ...frame, minHeight }} aria-label={t('comingSoon.title')}>
      <div inert aria-hidden>
        <PreviewContext.Provider value>{children}</PreviewContext.Provider>
      </div>
      <div style={glass}>
        <div style={label} role="status">
          <span style={icon}>
            <ClockCircleOutlined />
          </span>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {title ?? t('comingSoon.title')}
          </Typography.Title>
          {description !== null && (
            <Typography.Text type="secondary">{description ?? t('comingSoon.text')}</Typography.Text>
          )}
        </div>
      </div>
    </section>
  );
}
