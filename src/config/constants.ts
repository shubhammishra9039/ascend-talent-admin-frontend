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

// ── Catalog (backend/src/modules/catalog/catalog.model.ts) ──
export const CATALOG_KINDS = ['degree', 'program'] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];
export const CATALOG_STATUSES = ['draft', 'published', 'archived'] as const;
export type CatalogStatus = (typeof CATALOG_STATUSES)[number];
export const STUDY_MODES = ['online', 'offline', 'hybrid', 'distance'] as const;
export const DEGREE_LEVELS = ['certificate', 'diploma', 'ug', 'pg', 'doctorate'] as const;
export const PROGRAM_TYPES = ['training', 'certification', 'career', 'bootcamp'] as const;
export const MIN_QUALIFICATIONS = ['10th', '12th', 'diploma', 'ug', 'pg'] as const;

// ── Admissions (backend/src/modules/admissions/admission.model.ts) ──
export const ADMISSION_STATUSES = [
  'draft',
  'submitted',
  'under_review',
  'documents_required',
  'approved',
  'rejected',
  'enrolled',
  'withdrawn',
] as const;
export type AdmissionStatus = (typeof ADMISSION_STATUSES)[number];
export const ADMISSION_PAYMENT_STATUSES = ['unpaid', 'partial', 'paid', 'refunded'] as const;
export const ADMISSION_SORTS = ['newest', 'oldest', 'submitted'] as const;

// ── Payments (backend/src/modules/payments/payment.model.ts) ──
export const PAYMENT_STATUSES = ['created', 'pending', 'paid', 'failed', 'refunded', 'partially_refunded', 'cancelled'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const PAYMENT_CHANNELS = ['in_app', 'payment_link', 'offline'] as const;
export type PaymentChannel = (typeof PAYMENT_CHANNELS)[number];
export const PAYMENT_PURPOSES = ['admission_fee', 'course_purchase'] as const;
export type PaymentPurpose = (typeof PAYMENT_PURPOSES)[number];
export const PAYMENT_PLANS = ['installment', 'full'] as const;
export type PaymentPlan = (typeof PAYMENT_PLANS)[number];

/** Upload limits per purpose (backend/src/modules/files/files.service.ts UPLOAD_RULES; Cloudinary takes at most 100 MB). */
export const UPLOAD_RULES = {
  catalog_image: { mimeTypes: ['image/jpeg', 'image/png', 'image/webp'], maxSize: 2 * 1024 * 1024 },
  catalog_brochure: { mimeTypes: ['application/pdf'], maxSize: 10 * 1024 * 1024 },
  lesson_video: { mimeTypes: ['video/mp4', 'video/webm'], maxSize: 100 * 1024 * 1024 },
  lesson_attachment: { mimeTypes: ['application/pdf'], maxSize: 20 * 1024 * 1024 },
} as const;

// ── LMS (backend/src/modules/lms/lms.model.ts, assessments/assessment.model.ts) ──
export const COURSE_STATUSES = ['draft', 'published', 'archived'] as const;
export type CourseStatus = (typeof COURSE_STATUSES)[number];
export const COURSE_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const COURSE_LANGUAGES = ['en', 'hi', 'both'] as const;
export const LESSON_TYPES = ['video', 'article', 'pdf', 'quiz'] as const;
export type LessonType = (typeof LESSON_TYPES)[number];
export const VIDEO_SOURCES = ['upload', 'youtube', 'vimeo', 'url'] as const;
export type VideoSource = (typeof VIDEO_SOURCES)[number];
export const LESSON_STATUSES = ['draft', 'published'] as const;
export const ENROLLMENT_STATUSES = ['active', 'completed', 'cancelled'] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];
export const ASSESSMENT_TYPES = ['quiz', 'exam'] as const;
export const ASSESSMENT_STATUSES = ['draft', 'published'] as const;
export const QUESTION_TYPES = ['single', 'multiple', 'true_false'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export type UploadPurpose = keyof typeof UPLOAD_RULES;
