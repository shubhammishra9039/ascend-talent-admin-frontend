import type { PaymentChannel, PaymentPlan, PaymentPurpose, PaymentStatus } from '@/config/constants';
import type { AdmissionStudent } from '@/features/admissions/types';
import type { PaginationMeta } from '@/types/api';

/** backend paymentDto (amounts in paise) */
export interface Payment {
  id: string;
  paymentNo: string;
  purpose: PaymentPurpose;
  reference: { model: string; id: string; label: string | null };
  plan: PaymentPlan | null;
  amount: number;
  refundedAmount: number;
  currency: string;
  channel: PaymentChannel;
  gateway: string;
  status: PaymentStatus;
  /** Only while a payment link is still open */
  linkUrl: string | null;
  failureReason: string | null;
  offlineProof: { mode: string; utr: string | null; fileId: string | null; paidOn: string | null; note: string | null } | null;
  reviewNote: string | null;
  receipt: { number: string; issuedAt: string | null } | null;
  paidAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
}

export interface PaymentListItem extends Payment {
  student: AdmissionStudent | null;
}

export interface Transaction {
  id: string;
  type: 'charge' | 'refund' | 'adjustment';
  amount: number;
  status: string;
  gatewayRef: string;
  note: string | null;
  processedAt: string | null;
}

/** GET /admin/payments/:id */
export interface PaymentDetail extends PaymentListItem {
  gatewayIntentId: string | null;
  gatewaySessionId: string | null;
  receiptFileId: string | null;
  transactions: Transaction[];
}

export interface PaymentsMeta extends PaginationMeta {
  /** Settled payments matching the filters */
  totals?: { collected: number; refunded: number };
}

export interface PaymentListParams {
  page: number;
  limit: number;
  status?: PaymentStatus;
  channel?: PaymentChannel;
  purpose?: PaymentPurpose;
  studentId?: string;
  referenceId?: string;
  from?: string;
  to?: string;
  search?: string;
}
