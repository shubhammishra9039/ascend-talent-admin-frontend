'use client';

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CatalogKind, CatalogStatus } from '@/config/constants';
import { qk } from '@/lib/api/query-keys';
import { catalogApi } from './api';
import type { CatalogListParams } from './types';

export function useCatalogList(kind: CatalogKind, params: CatalogListParams, enabled = true) {
  return useQuery({
    queryKey: qk.catalog.list(kind, params),
    queryFn: () => catalogApi.list(kind, params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useCatalogItem(kind: CatalogKind, id: string | null) {
  return useQuery({
    queryKey: qk.catalog.detail(kind, id ?? ''),
    queryFn: () => catalogApi.get(kind, id!),
    enabled: Boolean(id),
    // The detail carries signed image / brochure URLs that expire.
    staleTime: 60_000,
  });
}

function useInvalidate(kind: CatalogKind) {
  const qc = useQueryClient();
  return (id?: string) => {
    void qc.invalidateQueries({ queryKey: qk.catalog.lists(kind) });
    if (id) void qc.invalidateQueries({ queryKey: qk.catalog.detail(kind, id) });
  };
}

export function useSaveCatalogItem(kind: CatalogKind, id: string | null) {
  const qc = useQueryClient();
  const invalidate = useInvalidate(kind);
  return useMutation({
    mutationFn: (body: object) => (id ? catalogApi.update(kind, id, body) : catalogApi.create(kind, body)),
    onSuccess: (detail) => {
      qc.setQueryData(qk.catalog.detail(kind, detail.id), detail);
      invalidate();
    },
  });
}

export function useSetCatalogStatus(kind: CatalogKind) {
  const qc = useQueryClient();
  const invalidate = useInvalidate(kind);
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CatalogStatus }) => catalogApi.setStatus(kind, id, status),
    onSuccess: (detail) => {
      qc.setQueryData(qk.catalog.detail(kind, detail.id), detail);
      invalidate();
    },
  });
}

export function useDeleteCatalogItem(kind: CatalogKind) {
  const invalidate = useInvalidate(kind);
  return useMutation({
    mutationFn: (id: string) => catalogApi.remove(kind, id),
    onSuccess: () => invalidate(),
  });
}

/** Total per status (undefined = all) for the filter tabs; only the total is used, so the smallest page is requested. */
export function useCatalogCounts(kind: CatalogKind, statuses: (CatalogListParams['status'] | undefined)[], filters: Pick<CatalogListParams, 'search'>) {
  return useQueries({
    queries: statuses.map((status) => {
      const params = { page: 1, limit: 1, ...filters, status };
      return { queryKey: qk.catalog.list(kind, params), queryFn: () => catalogApi.list(kind, params), placeholderData: keepPreviousData };
    }),
    combine: (results) => results.map((r) => r.data?.meta.total),
  });
}
