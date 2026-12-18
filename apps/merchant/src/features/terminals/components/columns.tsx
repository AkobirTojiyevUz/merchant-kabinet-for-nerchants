import { CellText, joinMeta } from '@uzcard/ui';
import { Typography, type TableColumnType } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProductCode } from '@/shared/types/domain';
import type { TerminalRow } from '../types';
import { ProductStatus, ProductTags } from './ProductStatus';

/**
 * Column building blocks shared by the terminals list and the product pages,
 * so a terminal looks the same everywhere.
 */
export function useTerminalColumns(onOpen: (tid: string) => void) {
  const { t } = useTranslation(['terminals', 'common']);

  return useMemo(
    () => ({
      terminal: {
        key: 'terminal',
        title: t('columns.terminal'),
        render: (_: unknown, row: TerminalRow) => (
          <CellText
            primary={
              <Typography.Link
                strong
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(row.tid);
                }}
              >
                {row.name ?? <span className="mono">{row.tid}</span>}
              </Typography.Link>
            }
            secondary={
              <>
                {row.name && <span className="mono">{row.tid}</span>}
                {row.name && (row.model || row.acquirerBank) ? ' · ' : ''}
                {joinMeta(row.model, row.acquirerBank)}
              </>
            }
          />
        ),
      } satisfies TableColumnType<TerminalRow>,

      branch: {
        key: 'branch',
        title: t('columns.branch'),
        render: (_: unknown, row: TerminalRow) => (
          <CellText primary={row.branch?.name ?? t('noBranch')} secondary={row.address} />
        ),
      } satisfies TableColumnType<TerminalRow>,

      products: {
        key: 'products',
        title: t('columns.products'),
        render: (_: unknown, row: TerminalRow) => <ProductTags terminal={row} />,
      } satisfies TableColumnType<TerminalRow>,

      product: (
        product: ProductCode,
        title = t(`common:product.${product}`),
      ): TableColumnType<TerminalRow> => ({
        key: product,
        title,
        render: (_: unknown, row: TerminalRow) => <ProductStatus terminal={row} product={product} />,
      }),
    }),
    [t, onOpen],
  );
}
