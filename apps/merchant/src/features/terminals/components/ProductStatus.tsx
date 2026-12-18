import { Flex, Tag, Tooltip, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { PRODUCTS, type ProductCode, type ProductStatus as Status } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';
import { useProductName, useReasonText } from '../labels';
import { cellStatus, productOf, statesKnown } from '../status';

const islamicTerms = (terminal: Terminal, separator: string) =>
  terminal.products?.islamic?.conditions.map((c) => c.term).join(separator);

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
  const terms = islamicTerms(terminal, ', ');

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

const TAG_COLORS: Record<Status, string> = {
  active: 'green',
  pending: 'gold',
  error: 'red',
  rejected: 'default',
  suspended: 'orange',
};

/** Compact list cell: one tag per connected product, the reason in a tooltip. */
export function ProductTags({ terminal }: { terminal: Terminal }) {
  const { t } = useTranslation(['terminals', 'common']);
  const productName = useProductName();
  const reasonText = useReasonText();
  const present = PRODUCTS.flatMap((product) => {
    const state = productOf(terminal, product);
    return state ? [{ product, state }] : [];
  });

  if (!statesKnown(terminal)) return <StatusBadge group="productStatus" value="unknown" />;
  if (!present.length) {
    return (
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {t('noProducts')}
      </Typography.Text>
    );
  }

  return (
    <Flex gap={6} wrap>
      {present.map(({ product, state }) => {
        const terms = product === 'islamic' && state.status === 'active' ? islamicTerms(terminal, '/') : null;
        const label = [
          productName(product),
          terms ? t('tagTerms', { terms }) : null,
          state.status === 'active' ? null : t(`common:status.productStatus.${state.status}`).toLowerCase(),
        ]
          .filter(Boolean)
          .join(' · ');
        const tag = (
          <Tag color={TAG_COLORS[state.status]} style={{ marginInlineEnd: 0 }}>
            {label}
          </Tag>
        );
        const reason = reasonText(state);
        return reason ? (
          <Tooltip key={product} title={reason}>
            {tag}
          </Tooltip>
        ) : (
          <span key={product}>{tag}</span>
        );
      })}
    </Flex>
  );
}
