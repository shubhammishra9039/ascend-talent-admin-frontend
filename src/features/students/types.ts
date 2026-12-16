import type { User } from '@/features/auth/types';
import type { AccountStatus, DocumentStatus, DocumentType, StudentSort, VerificationStatus } from '@/config/constants';

export interface StudentListParams {
  page: number;
  limit: number;
  search?: string;
  accountStatus?: 'active' | 'blocked';
  verificationStatus?: VerificationStatus;
  sort?: StudentSort;
}

/** Row of GET /admin/students */
export interface StudentListItem {
  id: string;
  userId: string;
  studentCode: string;
  name: string;
  email: string | null;
  phone: string | null;
  accountStatus: AccountStatus;
  verificationStatus: VerificationStatus;
  profileCompletion: number;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface StudentDocument {
  id: string;
  type: DocumentType;
  title: string | null;
  fileId: string;
  status: DocumentStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  uploadedAt: string | null;
}

export interface Education {
  id: string;
  level: string;
  boardOrUniversity: string;
  institution: string | null;
  stream: string | null;
  passingYear: number | null;
  scoreType: 'percentage' | 'cgpa' | null;
  score: number | null;
  isPursuing: boolean;
}

export interface WorkExperience {
  id: string;
  company: string;
  designation: string;
  from: string;
  to: string | null;
  current: boolean;
  description: string | null;
}

export interface StudentProfile {
  avatarFileId: string | null;
  dob: string | null;
  gender: string | null;
  category: string | null;
  nationality: string | null;
  fatherName: string | null;
  motherName: string | null;
  guardianPhone: string | null;
  address: {
    line1: string | null;
    line2: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    country: string | null;
  };
  aadhaarLast4: string | null;
  skills: string[];
  interests: string[];
  education: Education[];
  workExperience: WorkExperience[];
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  note: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string | null;
}

/** GET /admin/students/:id */
export interface StudentDetail {
  user: User;
  student: {
    id: string;
    studentCode: string;
    status: string;
    verificationStatus: VerificationStatus;
    profileCompletion: number;
    missingProfileItems: string[];
    createdAt: string | null;
  };
  profile: StudentProfile;
  documents: StudentDocument[];
  adminActivity: AuditEntry[];
}
