import { apiDownload, apiGet, apiGetPage, apiPatch, apiPost } from '@/lib/api/client';
import type { DocumentType } from '@/config/constants';
import type { AdmissionDetail, AdmissionListItem, AdmissionListParams } from './types';

const base = '/admin/admissions';

export const admissionsApi = {
  list: (params: AdmissionListParams) => apiGetPage<AdmissionListItem>(base, params),
  get: (id: string) => apiGet<AdmissionDetail>(`${base}/${id}`),
  exportCsv: (params: Omit<AdmissionListParams, 'page' | 'limit' | 'sort'>) => apiDownload(`${base}/export`, params, 'admissions.csv'),
  assign: (id: string, adminId: string | null) => apiPatch<AdmissionDetail>(`${base}/${id}/assign`, { adminId }),
  requestDocuments: (id: string, documentTypes: DocumentType[], note: string) =>
    apiPost<AdmissionDetail>(`${base}/${id}/request-documents`, { documentTypes, note }),
  approve: (id: string, note?: string) => apiPost<AdmissionDetail>(`${base}/${id}/approve`, note ? { note } : {}),
  reject: (id: string, reason: string) => apiPost<AdmissionDetail>(`${base}/${id}/reject`, { reason }),
  enroll: (id: string, note?: string) => apiPost<AdmissionDetail>(`${base}/${id}/enroll`, note ? { note } : {}),
};
