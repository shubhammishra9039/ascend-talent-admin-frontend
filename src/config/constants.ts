/** Enums mirrored from the backend models — keep in sync with backend/src/modules/**\/*.model.ts. */
export const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const ACCOUNT_STATUSES = ['pending', 'active', 'blocked'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const DOCUMENT_STATUSES = ['pending', 'verified', 'rejected'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const DOCUMENT_TYPES = [
  'photo',
  'aadhaar',
  'pan',
  'marksheet_10',
  'marksheet_12',
  'graduation_marksheet',
  'degree_certificate',
  'transfer_certificate',
  'migration_certificate',
  'caste_certificate',
  'income_certificate',
  'other',
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const STUDENT_SORTS = ['newest', 'oldest', 'name', 'completion'] as const;
export type StudentSort = (typeof STUDENT_SORTS)[number];

export const PAGE_SIZES = [10, 20, 50, 100] as const;
