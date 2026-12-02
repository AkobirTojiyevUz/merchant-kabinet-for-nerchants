import { Flex, Typography, type TableColumnType } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ProductCode } from '@/shared/types/domain';
import type { TerminalRow } from '../types';
import { ProductStatus } from './ProductStatus';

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
          <Flex vertical>
            <Typography.Link strong className="mono" onClick={() => onOpen(row.tid)}>
              {row.tid}
            </Typography.Link>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {`${row.model} · ${row.acquirerBank}`}
            </Typography.Text>
          </Flex>
        ),
      } satisfies TableColumnType<TerminalRow>,

      branch: {
        key: 'branch',
        title: t('columns.branch'),
        render: (_: unknown, row: TerminalRow) => (
          <Flex vertical>
            <Typography.Text>{row.branch?.name ?? t('noBranch')}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {row.address}
            </Typography.Text>
          </Flex>
        ),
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
