import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { downloadFile, http, merchantPath } from '@/shared/api';
import type { OperationFilters, OperationsPage } from './types';

/** Drops empty filters so the query string carries only what the user chose. */
const params = (filters: Partial<OperationFilters>) =>
  Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''));

export const operationsApi = {
  list: (merchantId: string, filters: OperationFilters) =>
    unwrap(http.get<OperationsPage>(merchantPath(merchantId, '/operations'), { params: params(filters) })),

  exportCsv(merchantId: string, filters: OperationFilters) {
    const { page: _p, pageSize: _s, ...rest } = filters;
    return downloadFile(merchantPath(merchantId, '/operations/export'), 'operations.csv', {
      ...params(rest),
      format: 'csv',
    });
  },
};

export const operationKeys = {
  all: (merchantId: string) => ['operations', merchantId] as const,
  list: (merchantId: string, filters: OperationFilters) =>
    [...operationKeys.all(merchantId), filters] as const,
};

export const operationQueries = {
  list: (merchantId: string, filters: OperationFilters) =>
    queryOptions({
      queryKey: operationKeys.list(merchantId, filters),
      queryFn: () => operationsApi.list(merchantId, filters),
      placeholderData: keepPreviousData,
    }),
};
