import { LoadingOutlined, MoreOutlined } from '@ant-design/icons';
import { App, Dropdown } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './RowActions.module.css';

export type RowActionTone = 'primary' | 'neutral' | 'success' | 'danger';

export interface RowAction<K extends string> {
  key: K;
  label: ReactNode;
  icon?: ReactNode;
  /** Colour of the tile; `danger` alone also makes it red. */
  tone?: RowActionTone;
  danger?: boolean;
  disabled?: boolean;
  /** Ask before running: the title and an optional consequence line. */
  confirm?: { title: ReactNode; description?: ReactNode; okText?: string };
}

interface Props<K extends string> {
  actions: RowAction<K>[];
  onSelect: (key: K) => void;
  /** The action that is running: its tile spins and the others wait. */
  busy?: K | null;
  /** How many actions show as tiles; the rest go under «Actions». */
  inline?: number;
}

/**
 * Table row actions as tinted tiles, as in the Hissa admin: the first few are visible,
 * the rest sit behind one «Actions» tile. Clicks never reach the row.
 */
export function RowActions<K extends string>({ actions, onSelect, busy, inline = 2 }: Props<K>) {
  const { t } = useTranslation('ui');
  const { modal } = App.useApp();
  if (!actions.length) return null;

  const run = (action: RowAction<K>) => {
    if (!action.confirm) return onSelect(action.key);
    void modal.confirm({
      title: action.confirm.title,
      content: action.confirm.description,
      okText: action.confirm.okText ?? t('actions.confirm'),
      cancelText: t('actions.cancel'),
      okButtonProps: { danger: action.danger },
      onOk: () => onSelect(action.key),
    });
  };

  // a menu with a single item is no shortcut: show it as a tile instead
  const shown = actions.length === inline + 1 ? actions : actions.slice(0, inline);
  const rest = actions.slice(shown.length);
  const waiting = busy != null;

  return (
    <div className={styles.row} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      {shown.map((action) => {
        const tone = action.tone ?? (action.danger ? 'danger' : 'neutral');
        const icon = busy === action.key ? <LoadingOutlined /> : action.icon;
        return (
          <button
            key={action.key}
            type="button"
            className={`${styles.tile} ${styles[tone] ?? ''}`}
            disabled={action.disabled || waiting}
            aria-busy={busy === action.key || undefined}
            onClick={() => run(action)}
          >
            {icon && (
              <span className={styles.icon} aria-hidden>
                {icon}
              </span>
            )}
            {action.label}
          </button>
        );
      })}
      {rest.length > 0 && (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          disabled={waiting}
          menu={{
            items: rest.map(({ key, label, icon, danger, tone, disabled }) => ({
              key,
              label,
              icon,
              danger: danger || tone === 'danger',
              disabled,
            })),
            onClick: ({ key }) => run(rest.find((a) => a.key === key)!),
          }}
        >
          <button type="button" className={`${styles.tile} ${styles.more}`} disabled={waiting}>
            <span className={styles.icon} aria-hidden>
              {rest.some((a) => a.key === busy) ? <LoadingOutlined /> : <MoreOutlined />}
            </span>
            {t('actions.more')}
          </button>
        </Dropdown>
      )}
    </div>
  );
}
