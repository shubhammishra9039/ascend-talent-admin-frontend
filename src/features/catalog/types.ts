import type { CatalogKind, CatalogStatus } from '@/config/constants';
import type { ContentText } from '@/types/api';

export interface Fees {
  total: number;
  perSemester: number | null;
  registrationFee: number;
  currency: string;
}

export interface Intake {
  name: string;
  startDate: string;
  applicationDeadline: string | null;
  seats: number | null;
  schedule: string | null;
}

/** Row of GET /admin/degrees and /admin/programs */
export interface CatalogListItem {
  id: string;
  kind: CatalogKind;
  slug: string;
  title: ContentText | null;
  mode: string;
  durationMonths: number;
  fees: Fees;
  isFeatured: boolean;
  nextIntake: Intake | null;
  status: CatalogStatus;
  updatedAt: string | null;
  // degree
  level?: string | null;
  university?: { name: string | null; location: string | null };
  // program
  type?: string | null;
  category?: string | null;
  placementAssistance?: boolean;
}

/** GET /admin/degrees/:id and /admin/programs/:id */
export interface CatalogDetail extends Omit<CatalogListItem, 'university'> {
  shortDescription: ContentText | null;
  description: ContentText | null;
  highlights: ContentText[];
  eligibility: { text: ContentText | null; minQualification: string | null; minPercentage: number | null };
  specializations: string[];
  emiAvailable: boolean;
  requiredDocuments: string[];
  intakes: Intake[];
  openIntakes: string[];
  thumbnailFileId: string | null;
  brochureFileId: string | null;
  thumbnailUrl: string | null;
  brochureUrl: string | null;
  sortOrder: number;
  publishedAt: string | null;
  createdAt: string | null;
  // degree
  university?: { name: string | null; accreditation: string[]; location: string | null };
  totalSemesters?: number | null;
  curriculum?: { semester: number | null; subjects: string[] }[];
  // program
  skillsCovered?: string[];
  degreeId?: string | null;
}

export interface CatalogListParams {
  page: number;
  limit: number;
  search?: string;
  status?: CatalogStatus;
}
