import type { PaymentPlan } from '@/config/constants';
import { apiDownload, apiGet, apiGetPage, apiPost } from '@/lib/api/client';
import type { Payment, PaymentDetail, PaymentListItem, PaymentListParams, PaymentsMeta } from './types';

const base = '/admin/payments';

export const paymentsApi = {
  list: async (params: PaymentListParams) => {
    const page = await apiGetPage<PaymentListItem>(base, params);
    return { items: page.items, meta: page.meta as PaymentsMeta };
  },
  get: (id: string) => apiGet<PaymentDetail>(`${base}/${id}`),
  exportCsv: (params: Omit<PaymentListParams, 'page' | 'limit'>) => apiDownload(`${base}/export`, params, 'payments.csv'),
  createLink: (admissionId: string, plan: PaymentPlan) => apiPost<Payment>(`${base}/links`, { admissionId, plan }),
  reconcile: () => apiPost<{ checked: number; settled: number; closed: number }>(`${base}/reconcile`),
  receipt: (id: string) => apiGet<{ url: string; receiptNo: string }>(`${base}/${id}/receipt`),
  reviewOffline: (id: string, approve: boolean, note?: string) =>
    apiPost<PaymentDetail>(`${base}/${id}/verify-offline`, { approve, ...(note ? { note } : {}) }),
  refund: (id: string, reason: string, amount?: number) =>
    apiPost<PaymentDetail>(`${base}/${id}/refund`, { reason, ...(amount !== undefined ? { amount } : {}) }),
};
