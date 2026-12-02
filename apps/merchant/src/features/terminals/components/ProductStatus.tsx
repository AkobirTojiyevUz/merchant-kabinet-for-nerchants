import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import type { ProductCode } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';
import { useReasonText } from '../labels';
import { cellStatus, productOf } from '../status';

interface Props {
  terminal: Terminal;
  product: ProductCode;
  /** Reason under the badge (error / rejection / suspension). */
  withReason?: boolean;
}

/** Product cell: status badge, reason line and, for Islamic installment, the active terms. */
export function ProductStatus({ terminal, product, withReason = true }: Props) {
  const { t } = useTranslation('terminals');
  const reasonText = useReasonText();
  const state = productOf(terminal, product);
  const reason = withReason ? reasonText(state) : null;
  const terms = terminal.products.islamic?.conditions.map((c) => c.term).join(', ');

  return (
    <Flex vertical gap={4} align="start">
      <StatusBadge group="productStatus" value={cellStatus(terminal, product)} />
      {product === 'islamic' && terms && (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {t('conditionsShort', { terms })}
        </Typography.Text>
      )}
      {reason && (
        <Typography.Text type="secondary" style={{ fontSize: 12, maxWidth: 280 }}>
          {reason}
        </Typography.Text>
      )}
    </Flex>
  );
}
