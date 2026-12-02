import type { UseQueryResult } from '@tanstack/react-query';
import { Button, Flex, Result, Skeleton } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface Props<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  skeletonRows?: number;
}

/** Loading / error / data switch for a whole page section. */
export function QueryState<T>({ query, children, skeletonRows = 6 }: Props<T>) {
  const { t } = useTranslation('ui');

  if (query.isPending) return <Skeleton active paragraph={{ rows: skeletonRows }} />;

  if (query.isError) {
    return (
      <Result
        status="warning"
        title={t('state.loadFailed')}
        subTitle={query.error.message}
        extra={
          <Flex justify="center">
            <Button onClick={() => void query.refetch()}>{t('actions.reload')}</Button>
          </Flex>
        }
      />
    );
  }

  return <>{children(query.data)}</>;
}
