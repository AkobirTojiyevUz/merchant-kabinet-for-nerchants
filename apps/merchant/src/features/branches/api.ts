import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http, merchantPath } from '@/shared/api';
import type { Branch, BranchPhoto } from '@/shared/types/entities';
import type {
  BranchFilter,
  BranchInput,
  BranchList,
  BranchSuggestion,
  GeocodeResult,
  ImportReport,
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
    unwrap(http.post<Branch>(path(m, `/branches/${id}/archive`), { moveTerminalsTo })),
  restore: (m: string, id: string) => unwrap(http.post<Branch>(path(m, `/branches/${id}/restore`))),

  uploadPhotos: (m: string, id: string, files: File[]) => {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    return unwrap(http.post<BranchPhoto[]>(path(m, `/branches/${id}/photos`), form));
  },
  deletePhoto: (m: string, id: string, photoId: string) =>
    unwrap(http.delete<BranchPhoto[]>(path(m, `/branches/${id}/photos/${photoId}`))),
  reorderPhotos: (m: string, id: string, ids: string[]) =>
    unwrap(http.put<BranchPhoto[]>(path(m, `/branches/${id}/photos/order`), { ids })),

  terminals: (m: string) => unwrap(http.get<TerminalOption[]>(path(m, '/branch-terminals'))),
  suggestions: (m: string) => unwrap(http.get<BranchSuggestion[]>(path(m, '/branch-suggestions'))),
  acceptSuggestion: (m: string, key: string) =>
    unwrap(http.post<Branch>(path(m, `/branch-suggestions/${encodeURIComponent(key)}/accept`))),
  dismissSuggestion: (m: string, key: string) =>
    unwrap(http.post<void>(path(m, `/branch-suggestions/${encodeURIComponent(key)}/dismiss`))),

  geocode: (q: string) => unwrap(http.get<GeocodeResult>('/geo/geocode', { params: { q } })),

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
  suggestions: (m: string) => [...branchKeys.all(m), 'suggestions'] as const,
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
  suggestions: (m: string) =>
    queryOptions({ queryKey: branchKeys.suggestions(m), queryFn: () => branchesApi.suggestions(m) }),
};
