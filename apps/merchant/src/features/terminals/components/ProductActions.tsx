import { Button, Flex, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useCanConnectProduct } from '@/features/products/api';
import { PRODUCTS, type ProductCode } from '@/shared/types/domain';
import type { Terminal } from '@/shared/types/entities';
import { useRetry, useTerminalRights } from '../hooks';
import { canConnect, isBlocked, isMccRejected, productOf, statesKnown } from '../status';
import type { ChangeRequest } from '../types';

interface Props {
  terminal: Terminal;
  product: ProductCode;
  onReview: (request: ChangeRequest) => void;
  size?: 'small' | 'middle';
  /** The connection was sent again. */
  onDone?: () => void;
}

/**
 * The single place that decides which product action a terminal offers:
 * retry on error, connect when absent, disable when connected. A blocked terminal can only be disabled.
 */
export function ProductActions({ terminal, product, onReview, size = 'small', onDone }: Props) {
  const { t } = useTranslation(['terminals', 'products']);
  const rights = useTerminalRights();
  const canConnectProduct = useCanConnectProduct();
  const state = productOf(terminal, product);
  const request = (action: ChangeRequest['action']) => onReview({ action, product, tids: [terminal.tid] });

  if (!statesKnown(terminal)) return null;
  if (state?.status === 'error' && !isBlocked(terminal))
    return <RetryButton terminal={terminal} product={product} size={size} onDone={onDone} />;
  if (!rights.change || isMccRejected(terminal)) return null;
  if (!state) {
    if (!canConnect(terminal, product)) return null;
    if (!canConnectProduct(product))
      return (
        <Tooltip title={t('products:unavailable.category')}>
          <Button size={size} disabled>
            {t('drawer.connect')}
          </Button>
        </Tooltip>
      );
    return (
      <Button size={size} onClick={() => request('connect')}>
        {t('drawer.connect')}
      </Button>
    );
  }
  return (
    <Button size={size} danger onClick={() => request('disable')}>
      {t('drawer.disable')}
    </Button>
  );
}

/** Re-sends a timed-out command; needs no signature. */
function RetryButton({
  terminal,
  product,
  size,
  onDone,
}: {
  terminal: Terminal;
  product: ProductCode;
  size: 'small' | 'middle';
  onDone?: () => void;
}) {
  const { t } = useTranslation('terminals');
  const rights = useTerminalRights();
  const retry = useRetry();
  if (!rights.manage) return null;
  return (
    <Button
      type="primary"
      size={size}
      loading={retry.isPending}
      onClick={() => retry.mutate({ tid: terminal.tid, product }, { onSuccess: onDone })}
    >
      {t('retry')}
    </Button>
  );
}

/** Retry buttons for every product in error — all a list row needs. Clicks stay here and don't open the row. */
export function RetryActions({ terminal }: { terminal: Terminal }) {
  if (isBlocked(terminal)) return null;
  const failing = PRODUCTS.filter((p) => productOf(terminal, p)?.status === 'error');
  if (!failing.length) return null;
  return (
    <Flex gap={6} wrap onClick={(e) => e.stopPropagation()}>
      {failing.map((p) => (
        <RetryButton key={p} terminal={terminal} product={p} size="small" />
      ))}
    </Flex>
  );
}
