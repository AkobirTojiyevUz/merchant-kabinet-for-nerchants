import { Caption, joinMeta } from '@uzcard/ui';
import { Checkbox, Empty, Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { ProductPills, type ProductPill } from '@/features/terminals/components/ProductStatus';
import { useSession } from '@/shared/session/useSession';
import { PRODUCTS } from '@/shared/types/domain';
import { Pill } from '@/shared/ui/StatusBadge';
import type { TerminalOption } from '../types';
import styles from './TerminalsField.module.css';

/** Every product the terminal has, in catalogue order; null while the states are unknown. */
const pills = ({ products }: TerminalOption): ProductPill[] | null =>
  products &&
  PRODUCTS.flatMap((product) => {
    const status = products[product];
    return status ? [{ product, status }] : [];
  });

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
  const { taxIdType } = useSession();
  if (!options.length)
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={t('form.noTerminals', { context: taxIdType })}
      />
    );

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
                {movesFrom && <Pill tone="warning">{t('form.movesFrom', { branch: o.branchName })}</Pill>}
              </Flex>
              <Caption>
                {joinMeta(
                  o.model,
                  o.address,
                  own
                    ? t('form.inThisBranch')
                    : o.branchName
                      ? t('form.currentlyIn', { branch: o.branchName })
                      : t('form.noBranch'),
                )}
              </Caption>
              <ProductPills items={pills(o)} />
            </Flex>
          </label>
        );
      })}
    </Flex>
  );
}
