import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import type { CSSProperties, ReactNode } from 'react';
import type { Hue } from '../../tokens/semantic';
import { hueStyle } from '../../lib/hue';
import styles from './data.module.css';
import { GoArrow, goArrowMotion } from './GoArrow';

interface PanelProps {
  title?: ReactNode;
  description?: ReactNode;
  /** Actions on the right of the heading. */
  extra?: ReactNode;
  /** Buttons in a footer strip (save / cancel). */
  footer?: ReactNode;
  /** Content touches the edges: tables, lists. A divider separates it from the heading. */
  flush?: boolean;
  /** A divider under the heading even with padded content. */
  divided?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** A section of a page: white card with a heading, optional description and actions, then content. */
export function Panel({
  title,
  description,
  extra,
  footer,
  flush,
  divided,
  className,
  style,
  children,
}: PanelProps) {
  const hasHead = !!(title || description || extra);
  return (
    <section className={className ? `${styles.panel} ${className}` : styles.panel} style={style}>
      {hasHead && (
        <div
          className={flush || divided ? `${styles.panelHead} ${styles.panelHeadDivided}` : styles.panelHead}
        >
          <div className={styles.panelHeadText}>
            {title && <h2 className={styles.panelTitle}>{title}</h2>}
            {description && <p className={styles.panelDescription}>{description}</p>}
          </div>
          {extra && <div className={styles.panelExtra}>{extra}</div>}
        </div>
      )}
      {children !== undefined && (
        <div className={flush ? `${styles.panelBody} ${styles.panelBodyFlush}` : styles.panelBody}>
          {children}
        </div>
      )}
      {footer && <div className={styles.panelFooter}>{footer}</div>}
    </section>
  );
}

/** Label / value pairs (реквизиты, параметры терминала): two columns, one on a phone. */
export function KeyValue({ items }: { items: { key: string; label: ReactNode; value: ReactNode }[] }) {
  return (
    <dl className={styles.kv}>
      {items.map((item) => (
        <div key={item.key} className={styles.kvRow}>
          <dt>{item.label}</dt>
          <dd>{item.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

interface StatCardProps {
  label: ReactNode;
  value?: ReactNode;
  /** Colours the heading and the figure when it needs attention. */
  tone?: 'default' | 'warning' | 'danger' | 'success';
  /** Colour of the heading while there is no tone: the section the figure belongs to, or just its own. */
  hue?: Hue;
  /** Change against the previous period, see `StatDelta`. */
  delta?: ReactNode;
  /** One muted line under the figure: period, unit, explanation. */
  hint?: ReactNode;
  icon?: ReactNode;
  /** Extra lines or a list instead of / under the figure. */
  children?: ReactNode;
  /** Makes the whole card a link to the section behind the figure; links inside it keep their own destination. */
  onClick?: () => void;
}

/** A key figure: tinted heading with the label, big number, change, hint; clickable when it leads somewhere. */
export function StatCard({
  label,
  value,
  tone = 'default',
  hue,
  delta,
  hint,
  icon,
  children,
  onClick,
}: StatCardProps) {
  const body = (
    <>
      <div className={styles.statLabel}>
        {icon && (
          <span className={styles.statIcon} aria-hidden>
            {icon}
          </span>
        )}
        <span className={styles.statLabelText}>{label}</span>
        {onClick && <GoArrow />}
      </div>
      <div className={styles.statMain}>
        {value !== undefined && <div className={styles.statValue}>{value}</div>}
        {delta}
        {hint && <div className={styles.statHint}>{hint}</div>}
        {children && <div className={styles.statBody}>{children}</div>}
      </div>
    </>
  );

  const colored = tone === 'default' ? hue : undefined;
  const variant = colored ? 'hue' : tone;
  const className = variant === 'default' ? styles.stat : `${styles.stat} ${styles[`stat_${variant}`]}`;
  const style = colored && hueStyle(colored);
  if (!onClick)
    return (
      <div className={className} style={style}>
        {body}
      </div>
    );
  return (
    <div
      role="link"
      tabIndex={0}
      className={`${className} ${styles.statClickable}`}
      style={style}
      {...goArrowMotion}
      onClick={(e) => {
        if (!(e.target as Element).closest('a, button')) onClick();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target === e.currentTarget) onClick();
      }}
    >
      {body}
    </div>
  );
}

/** Change of a figure: green arrow up, red arrow down, or a dash when there is nothing to compare. */
export function StatDelta({ value, children }: { value: number | null; children: ReactNode }) {
  if (value === null) return <span className={styles.delta}>{children}</span>;
  const up = value >= 0;
  return (
    <span className={`${styles.delta} ${up ? styles.deltaUp : styles.deltaDown}`}>
      {up ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
      {children}
    </span>
  );
}

/** Responsive row of `StatCard`s: as many columns as fit, never narrower than `min`; cards of 240px+ stack on a phone. */
export function StatGrid({ children, min = 200 }: { children: ReactNode; min?: number }) {
  return (
    <div
      className={min >= 240 ? `${styles.statGrid} ${styles.statGridWide}` : styles.statGrid}
      style={{ '--stat-min': `${min}px` } as CSSProperties}
    >
      {children}
    </div>
  );
}
