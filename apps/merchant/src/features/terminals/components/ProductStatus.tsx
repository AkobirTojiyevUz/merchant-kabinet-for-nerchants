import { Caption, Pill, type Tone } from '@uzcard/ui';
import { Flex, Tooltip } from 'antd';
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
      {product === 'islamic' && terms && <Caption>{t('conditionsShort', { terms })}</Caption>}
      {reason && <Caption style={{ maxWidth: 280 }}>{reason}</Caption>}
    </Flex>
  );
}

const TAG_TONES: Record<Status, Tone> = {
  active: 'success',
  pending: 'warning',
  error: 'danger',
  rejected: 'neutral',
  suspended: 'suspended',
};

export interface ProductPill {
  product: ProductCode;
  status: Status;
  /** Active Islamic terms, e.g. «6/12». */
  terms?: string | null;
  /** Error, rejection or suspension reason, shown in a tooltip. */
  reason?: string | null;
}

/**
 * One tag per connected product: `null` — states unknown (integration-hub is down),
 * an empty list — nothing connected.
 */
export function ProductPills({ items }: { items: ProductPill[] | null }) {
  const { t } = useTranslation(['terminals', 'common']);
  const productName = useProductName();

  if (!items) return <StatusBadge group="productStatus" value="unknown" />;
  if (!items.length) return <Caption>{t('noProducts')}</Caption>;

  return (
    <Flex gap={6} wrap>
      {items.map(({ product, status, terms, reason }) => {
        const label = [
          productName(product),
          terms ? t('tagTerms', { terms }) : null,
          status === 'active' ? null : t(`common:status.productStatus.${status}`).toLowerCase(),
        ]
          .filter(Boolean)
          .join(' · ');
        const tag = <Pill tone={TAG_TONES[status]}>{label}</Pill>;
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

/** Compact list cell: one tag per connected product, the reason in a tooltip. */
export function ProductTags({ terminal }: { terminal: Terminal }) {
  const reasonText = useReasonText();
  const items = statesKnown(terminal)
    ? PRODUCTS.flatMap((product) => {
        const state = productOf(terminal, product);
        if (!state) return [];
        const terms = product === 'islamic' && state.status === 'active' ? islamicTerms(terminal, '/') : null;
        return [{ product, status: state.status, terms, reason: reasonText(state) }];
      })
    : null;
  return <ProductPills items={items} />;
}
