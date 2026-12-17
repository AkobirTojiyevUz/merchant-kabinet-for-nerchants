import { joinMeta } from '@uzcard/ui';
import { Checkbox, Empty, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { Pill, StatusBadge } from '@/shared/ui/StatusBadge';
import type { TerminalOption } from '../types';
import styles from './TerminalsField.module.css';

interface Props {
  value?: string[];
  onChange?: (value: string[]) => void;
  options: TerminalOption[];
  /** Branch being edited; its own terminals stay checked (they move only by choosing another branch). */
  branchId: string | null;
  disabled?: boolean;
}

export function TerminalsField({ value = [], onChange, options, branchId, disabled }: Props) {
  const { t } = useTranslation('branches');
  if (!options.length)
    return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('form.noTerminals')} />;

  const toggle = (tid: string, checked: boolean) =>
    onChange?.(checked ? [...value, tid] : value.filter((v) => v !== tid));

  return (
    <Flex vertical gap={8}>
      {options.map((o) => {
        const own = !!branchId && o.branchId === branchId;
        const checked = own || value.includes(o.tid);
        const movesFrom = checked && !own && o.branchName;
        return (
          <label key={o.tid} className={`${styles.option} ${checked ? styles.on : ''}`}>
            <Checkbox
              checked={checked}
              disabled={disabled || own}
              onChange={(e) => toggle(o.tid, e.target.checked)}
            />
            <Flex vertical gap={2} style={{ flex: 1, minWidth: 0 }}>
              <Flex gap={8} wrap align="center">
                <Typography.Text strong className="mono">
                  {o.tid}
                </Typography.Text>
                <StatusBadge group="productStatus" value={o.bnpl ?? 'none'} />
                {movesFrom && <Pill tone="warning">{t('form.movesFrom', { branch: o.branchName })}</Pill>}
              </Flex>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {joinMeta(
                  o.model,
                  o.address,
                  own
                    ? t('form.inThisBranch')
                    : o.branchName
                      ? t('form.currentlyIn', { branch: o.branchName })
                      : t('form.noBranch'),
                )}
              </Typography.Text>
            </Flex>
          </label>
        );
      })}
    </Flex>
  );
}
