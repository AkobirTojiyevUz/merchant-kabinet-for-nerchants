import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath, numericId } from '@/shared/api';
import type { ProductStatus } from '@/shared/types/domain';
import type { Branch, BranchPhoto } from '@/shared/types/entities';
import type {
  BranchFilter,
  BranchInput,
  BranchList,
  ImportReport,
  ReverseGeocode,
  TerminalOption,
} from './types';

const path = merchantPath;

export const branchesApi = {
  list: (m: string, params: { q?: string; filter: BranchFilter }) =>
    unwrap(http.get<BranchList>(path(m, '/branches'), { params })),
  get: (m: string, id: string) => unwrap(http.get<Branch>(path(m, `/branches/${id}`))),
  create: (m: string, input: BranchInput) => unwrap(http.post<Branch>(path(m, '/branches'), input)),
  update: (m: string, id: string, input: BranchInput) =>
    unwrap(http.put<Branch>(path(m, `/branches/${id}`), input)),
  archive: (m: string, id: string, moveTerminalsTo: string | null) =>
    unwrap(
      http.post<Branch>(path(m, `/branches/${id}/archive`), {
        moveTerminalsTo: moveTerminalsTo ? numericId(moveTerminalsTo) : undefined,
      }),
    ),

  restore: (m: string, id: string) => unwrap(http.post<Branch>(path(m, `/branches/${id}/restore`))),
  publish: (m: string, id: string) => unwrap(http.post<Branch>(path(m, `/branches/${id}/publish`))),
  unpublish: (m: string, id: string) => unwrap(http.post<Branch>(path(m, `/branches/${id}/unpublish`))),

  uploadPhotos: (m: string, id: string, files: File[]) => {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    return unwrap(http.post<BranchPhoto[]>(path(m, `/branches/${id}/photos`), form));
  },
  deletePhoto: (m: string, id: string, photoId: string) =>
    unwrap(http.delete<BranchPhoto[]>(path(m, `/branches/${id}/photos/${photoId}`))),
  reorderPhotos: (m: string, id: string, ids: string[]) =>
    unwrap(http.put<BranchPhoto[]>(path(m, `/branches/${id}/photos/order`), { ids: ids.map(numericId) })),

  terminals: (m: string) =>
    unwrap(
      http.get<(TerminalOption & { uzcard?: ProductStatus | null })[]>(path(m, '/branch-terminals')),
    ).then(
      // Dev still names the BNPL status `uzcard`.
      (rows) => rows.map(({ uzcard, ...row }) => ({ ...row, bnpl: row.bnpl ?? uzcard ?? null })),
    ),

  reverseGeocode: (point: { lat: number; lng: number }) =>
    unwrap(http.get<ReverseGeocode>('/geo/reverse', { params: point })),

  validateImport: (m: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return unwrap(http.post<ImportReport>(path(m, '/branches/import'), form));
  },
  applyImport: (m: string, id: string) =>
    unwrap(http.post<{ applied: number; skipped: number }>(path(m, `/branch-imports/${id}/apply`))),
};

export const branchKeys = {
  all: (m: string) => ['branches', m] as const,
  list: (m: string, params: object) => [...branchKeys.all(m), 'list', params] as const,
  detail: (m: string, id: string) => [...branchKeys.all(m), 'detail', id] as const,
  terminals: (m: string) => [...branchKeys.all(m), 'terminals'] as const,
};

export const branchQueries = {
  list: (m: string, params: { q?: string; filter: BranchFilter }) =>
    queryOptions({
      queryKey: branchKeys.list(m, params),
      queryFn: () => branchesApi.list(m, params),
      placeholderData: keepPreviousData,
    }),
  detail: (m: string, id: string) =>
    queryOptions({ queryKey: branchKeys.detail(m, id), queryFn: () => branchesApi.get(m, id) }),
  terminals: (m: string) =>
    queryOptions({ queryKey: branchKeys.terminals(m), queryFn: () => branchesApi.terminals(m) }),
};
