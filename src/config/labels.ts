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
  published: 'Published',
  archived: 'Archived',
  enrolled: 'Enrolled',
  withdrawn: 'Withdrawn',
  unpaid: 'Unpaid',
  partial: 'Partly paid',
  refunded: 'Refunded',
  partially_refunded: 'Partly refunded',
  succeeded: 'Succeeded',
  completed: 'Completed',
  in_progress: 'In progress',
  expired: 'Expired',
  created: 'Awaiting payment',
  cancelled: 'Cancelled',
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

export const STUDY_MODE_LABELS: Record<string, string> = {
  online: 'Online',
  offline: 'On campus',
  hybrid: 'Hybrid',
  distance: 'Distance',
};

export const DEGREE_LEVEL_LABELS: Record<string, string> = {
  certificate: 'Certificate',
  diploma: 'Diploma',
  ug: 'Undergraduate',
  pg: 'Postgraduate',
  doctorate: 'Doctorate',
};

export const PROGRAM_TYPE_LABELS: Record<string, string> = {
  training: 'Training',
  certification: 'Certification',
  career: 'Career program',
  bootcamp: 'Bootcamp',
};

export const PAYMENT_CHANNEL_LABELS: Record<string, string> = {
  in_app: 'In app',
  payment_link: 'Payment link',
  offline: 'Offline',
};

export const PAYMENT_PURPOSE_LABELS: Record<string, string> = {
  admission_fee: 'Admission fee',
  course_purchase: 'Course purchase',
};

export const COURSE_LEVEL_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const COURSE_LANGUAGE_LABELS: Record<string, string> = { en: 'English', hi: 'Hindi', both: 'English & Hindi' };

export const LESSON_TYPE_LABELS: Record<string, string> = { video: 'Video', article: 'Article', pdf: 'PDF', quiz: 'Quiz' };

export const VIDEO_SOURCE_LABELS: Record<string, string> = {
  upload: 'Upload a file',
  youtube: 'YouTube link',
  vimeo: 'Vimeo link',
  url: 'Other video URL',
};

export const QUESTION_TYPE_LABELS: Record<string, string> = {
  single: 'One correct answer',
  multiple: 'Several correct answers',
  true_false: 'True / false',
};

export const ENROLLMENT_SOURCE_LABELS: Record<string, string> = { free: 'Free', purchase: 'Purchased', admin: 'Added by admin' };

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  charge: 'Payment',
  refund: 'Refund',
  adjustment: 'Adjustment',
};

export const PAYMENT_PLAN_LABELS: Record<string, string> = {
  installment: 'Next installment',
  full: 'Full amount due',
};

export const OFFLINE_MODE_LABELS: Record<string, string> = {
  bank_transfer: 'Bank transfer',
  upi: 'UPI',
  cash: 'Cash',
  cheque: 'Cheque',
  dd: 'Demand draft',
};

export const ADMISSION_SORT_LABELS = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  submitted: 'Recently submitted',
} as const;

export const ACTOR_LABELS: Record<string, string> = { student: 'Student', admin: 'Admin', system: 'System' };
