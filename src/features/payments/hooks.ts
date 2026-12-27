'use client';

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PaymentPlan } from '@/config/constants';
import { qk } from '@/lib/api/query-keys';
import { paymentsApi } from './api';
import type { PaymentListParams } from './types';

export function usePayments(params: PaymentListParams, enabled = true) {
  return useQuery({
    queryKey: qk.payments.list(params),
    queryFn: () => paymentsApi.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Total per status (undefined = all) for the filter tabs; only the total is used, so the smallest page is requested. */
export function usePaymentCounts(
  statuses: (PaymentListParams['status'] | undefined)[],
  filters: Omit<PaymentListParams, 'page' | 'limit' | 'status'>,
) {
  return useQueries({
    queries: statuses.map((status) => {
      const params = { page: 1, limit: 1, ...filters, status };
      return {
        queryKey: qk.payments.list(params),
        queryFn: () => paymentsApi.list(params),
        placeholderData: keepPreviousData,
      };
    }),
    combine: (results) => results.map((r) => r.data?.meta.total),
  });
}

export function usePayment(id: string) {
  return useQuery({ queryKey: qk.payments.detail(id), queryFn: () => paymentsApi.get(id) });
}

function useRefreshAfterMoney() {
  const qc = useQueryClient();
  return (id?: string) => {
    void qc.invalidateQueries({ queryKey: qk.payments.lists });
    if (id) void qc.invalidateQueries({ queryKey: qk.payments.detail(id) });
    // Paying / refunding changes the application's payment status (and may enrol the student).
    void qc.invalidateQueries({ queryKey: qk.admissions.all });
  };
}

/** Approve / reject an offline proof. Waits for the server; a 409 means someone else reviewed it first. */
export function useReviewOffline(id: string) {
  const qc = useQueryClient();
  const refresh = useRefreshAfterMoney();
  return useMutation({
    mutationFn: ({ approve, note }: { approve: boolean; note?: string }) =>
      paymentsApi.reviewOffline(id, approve, note),
    onSuccess: (detail) => qc.setQueryData(qk.payments.detail(id), detail),
    onSettled: () => refresh(id),
  });
}

export function useRefund(id: string) {
  const qc = useQueryClient();
  const refresh = useRefreshAfterMoney();
  return useMutation({
    mutationFn: ({ reason, amount }: { reason: string; amount?: number }) => paymentsApi.refund(id, reason, amount),
    onSuccess: (detail) => qc.setQueryData(qk.payments.detail(id), detail),
    onSettled: () => refresh(id),
  });
}

export function useCreatePaymentLink() {
  const refresh = useRefreshAfterMoney();
  return useMutation({
    mutationFn: ({ admissionId, plan }: { admissionId: string; plan: PaymentPlan }) =>
      paymentsApi.createLink(admissionId, plan),
    onSuccess: () => refresh(),
  });
}

export function useReconcile() {
  const refresh = useRefreshAfterMoney();
  return useMutation({ mutationFn: paymentsApi.reconcile, onSuccess: () => refresh() });
}

export function useExportPayments() {
  return useMutation({ mutationFn: paymentsApi.exportCsv });
}

export function useReceipt() {
  return useMutation({ mutationFn: paymentsApi.receipt });
}
