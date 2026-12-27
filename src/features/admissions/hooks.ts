'use client';

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DocumentType } from '@/config/constants';
import { qk } from '@/lib/api/query-keys';
import { admissionsApi } from './api';
import type { AdmissionDetail, AdmissionListParams } from './types';

export function useAdmissions(params: AdmissionListParams, enabled = true) {
  return useQuery({
    queryKey: qk.admissions.list(params),
    queryFn: () => admissionsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useAdmission(id: string) {
  return useQuery({ queryKey: qk.admissions.detail(id), queryFn: () => admissionsApi.get(id) });
}

export type AdmissionAction =
  | { type: 'assign'; adminId: string | null }
  | { type: 'request-documents'; documentTypes: DocumentType[]; note: string }
  | { type: 'approve'; note?: string }
  | { type: 'reject'; reason: string }
  | { type: 'enroll'; note?: string };

/**
 * Every review action returns the fresh detail. No optimistic updates: these are audited decisions,
 * and on a 409 (another admin acted first) the detail is refetched so the page shows the real state.
 */
export function useAdmissionAction(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (action: AdmissionAction): Promise<AdmissionDetail> => {
      switch (action.type) {
        case 'assign':
          return admissionsApi.assign(id, action.adminId);
        case 'request-documents':
          return admissionsApi.requestDocuments(id, action.documentTypes, action.note);
        case 'approve':
          return admissionsApi.approve(id, action.note);
        case 'reject':
          return admissionsApi.reject(id, action.reason);
        case 'enroll':
          return admissionsApi.enroll(id, action.note);
      }
    },
    onSuccess: (detail) => qc.setQueryData(qk.admissions.detail(id), detail),
    onError: () => void qc.invalidateQueries({ queryKey: qk.admissions.detail(id) }),
    onSettled: () => void qc.invalidateQueries({ queryKey: qk.admissions.lists }),
  });
}

export function useExportAdmissions() {
  return useMutation({ mutationFn: admissionsApi.exportCsv });
}

/** Total per status (undefined = all) for the filter tabs; only the total is used, so the smallest page is requested. */
export function useAdmissionCounts(statuses: (AdmissionListParams['status'] | undefined)[], filters: Omit<AdmissionListParams, 'page' | 'limit' | 'status' | 'sort'>) {
  return useQueries({
    queries: statuses.map((status) => {
      const params = { page: 1, limit: 1, ...filters, status };
      return { queryKey: qk.admissions.list(params), queryFn: () => admissionsApi.list(params), placeholderData: keepPreviousData };
    }),
    combine: (results) => results.map((r) => r.data?.meta.total),
  });
}
