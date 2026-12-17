import type { AdmissionStatus, CatalogKind, DocumentType } from '@/config/constants';
import type { AuditEntry, StudentDocument } from '@/features/students/types';

export interface AdmissionStudent {
  id: string;
  userId: string;
  studentCode: string;
  name: string;
  phone: string | null;
  email: string | null;
  verificationStatus: string;
}

/** Row of GET /admin/admissions */
export interface AdmissionListItem {
  id: string;
  applicationNo: string;
  targetType: CatalogKind;
  targetId: string;
  targetTitle: { en: string };
  targetSlug: string;
  specialization: string | null;
  intake: string | null;
  status: AdmissionStatus;
  paymentStatus: string;
  submittedAt: string | null;
  decidedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  student: AdmissionStudent | null;
  assignedTo: { id: string; name: string } | null;
}

export interface FeeSnapshot {
  total: number;
  registrationFee: number;
  perSemester: number | null;
  currency: string;
  /** Course fee + registration fee */
  payable: number;
  /** Paying at least this enrols the student automatically */
  firstInstallment: number;
  installment: number;
}

export interface StatusHistoryEntry {
  status: AdmissionStatus;
  note: string | null;
  byType: 'student' | 'admin' | 'system';
  at: string;
  by?: string | null;
}

/** GET /admin/admissions/:id */
export interface AdmissionDetail extends AdmissionListItem {
  documents: StudentDocument[];
  requestedDocuments: DocumentType[];
  feeSnapshot: FeeSnapshot | null;
  rejectionReason: string | null;
  statusHistory: StatusHistoryEntry[];
  formData: Record<string, unknown> | null;
  reviewNotes: string | null;
  adminActivity: AuditEntry[];
}

export interface AdmissionListParams {
  page: number;
  limit: number;
  status?: AdmissionStatus;
  targetType?: CatalogKind;
  targetId?: string;
  studentId?: string;
  assignedTo?: string;
  from?: string;
  to?: string;
  search?: string;
  sort?: 'newest' | 'oldest' | 'submitted';
}
