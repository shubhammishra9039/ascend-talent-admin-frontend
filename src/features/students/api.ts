import { apiGet, apiGetPage, apiPatch, apiPost } from '@/lib/api/client';
import type { StudentDetail, StudentDocument, StudentListItem, StudentListParams } from './types';

export const studentsApi = {
  list: (params: StudentListParams) => apiGetPage<StudentListItem>('/admin/students', params),
  detail: (id: string) => apiGet<StudentDetail>(`/admin/students/${id}`),
  setBlocked: (id: string, body: { blocked: boolean; reason?: string }) =>
    apiPatch<StudentDetail>(`/admin/students/${id}/status`, body),
  verifyDocument: (documentId: string) => apiPost<StudentDocument>(`/admin/students/documents/${documentId}/verify`),
  rejectDocument: (documentId: string, reason: string) =>
    apiPost<StudentDocument>(`/admin/students/documents/${documentId}/reject`, { reason }),
};
