/** Readable labels for backend enum values. Unknown values fall back to `humanize()`. */
import { humanize } from '@/lib/format';

export const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  verified: 'Verified',
  approved: 'Approved',
  paid: 'Paid',
  pending: 'Pending',
  under_review: 'Under review',
  documents_required: 'Documents required',
  submitted: 'Submitted',
  unverified: 'Unverified',
  inactive: 'Inactive',
  draft: 'Draft',
  blocked: 'Blocked',
  rejected: 'Rejected',
  failed: 'Failed',
};

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  photo: 'Photograph',
  aadhaar: 'Aadhaar card',
  pan: 'PAN card',
  marksheet_10: 'Class 10 marksheet',
  marksheet_12: 'Class 12 marksheet',
  graduation_marksheet: 'Graduation marksheet',
  degree_certificate: 'Degree certificate',
  transfer_certificate: 'Transfer certificate',
  migration_certificate: 'Migration certificate',
  caste_certificate: 'Caste certificate',
  income_certificate: 'Income certificate',
  other: 'Other document',
};

export const GENDER_LABELS: Record<string, string> = {
  male: 'Male',
  female: 'Female',
  other: 'Other',
  prefer_not_to_say: 'Prefer not to say',
};

export const CATEGORY_LABELS: Record<string, string> = {
  general: 'General',
  obc: 'OBC',
  sc: 'SC',
  st: 'ST',
  ews: 'EWS',
};

export const EDUCATION_LEVEL_LABELS: Record<string, string> = {
  '10th': 'Class 10',
  '12th': 'Class 12',
  diploma: 'Diploma',
  ug: 'Undergraduate',
  pg: 'Postgraduate',
  doctorate: 'Doctorate',
  other: 'Other',
};

/** Keys of `missingProfileItems` from the backend's profile completion check. */
export const MISSING_PROFILE_LABELS: Record<string, string> = {
  lastName: 'last name',
  email: 'verified email',
  dob: 'date of birth',
  gender: 'gender',
  address: 'address',
  education: 'education',
  photo: 'profile photo',
  idDocument: 'ID document (Aadhaar or PAN)',
};

export const STUDENT_SORT_LABELS = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  name: 'Name (A–Z)',
  completion: 'Profile completion',
} as const;

export function label(map: Record<string, string>, value: string | null | undefined): string {
  if (!value) return '';
  return map[value] ?? humanize(value);
}
