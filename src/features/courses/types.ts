import type { CourseStatus, EnrollmentStatus, LessonType, QuestionType, VideoSource } from '@/config/constants';
import type { AdmissionStudent } from '@/features/admissions/types';
import type { ContentText } from '@/types/api';

/** Row of GET /admin/courses (amounts in paise) */
export interface CourseListItem {
  id: string;
  slug: string;
  title: ContentText | null;
  shortDescription: ContentText | null;
  category: string;
  level: string;
  language: string;
  instructor: string | null;
  price: number;
  isFree: boolean;
  totalLessons: number;
  totalDurationSec: number;
  certificateEnabled: boolean;
  isFeatured: boolean;
  thumbnailFileId: string | null;
  status: CourseStatus;
  updatedAt: string | null;
}

export interface Lesson {
  id: string;
  title: ContentText | null;
  type: LessonType;
  durationSec: number;
  isPreview: boolean;
  sectionId: string;
  order: number;
  status: 'draft' | 'published';
  video: { source: VideoSource; fileId: string | null; url: string | null } | null;
  content: string | null;
  pdfFileId: string | null;
  attachmentFileIds: string[];
  assessmentId: string | null;
}

export interface Section {
  id: string;
  title: ContentText | null;
  lessons: Lesson[];
}

/** GET /admin/courses/:id */
export interface CourseDetail extends Omit<CourseListItem, 'instructor' | 'status' | 'updatedAt'> {
  thumbnailUrl: string | null;
  description: ContentText | null;
  highlights: ContentText[];
  instructor: { name: string; bio: string | null } | null;
  status: CourseStatus;
  publishedAt: string | null;
  activeEnrollments: number;
  sections: Section[];
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CourseListParams {
  page: number;
  limit: number;
  search?: string;
  status?: CourseStatus;
}

export interface Enrollment {
  id: string;
  courseId: string;
  source: 'free' | 'purchase' | 'admin';
  status: EnrollmentStatus;
  progress: { percent: number; completedLessons: string[]; lastLessonId: string | null; lastPositionSec: number };
  startedAt: string | null;
  completedAt: string | null;
  certificate: { number: string; issuedAt: string | null } | null;
}

export interface Learner extends Enrollment {
  student: AdmissionStudent | null;
  lastActivityAt: string | null;
}

// ── Assessments ──

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  marks: number;
  explanation: string | null;
  options: QuestionOption[];
}

export interface Assessment {
  id: string;
  courseId: string;
  lessonId: string | null;
  title: string;
  instructions: string | null;
  type: 'quiz' | 'exam';
  timeLimitSec: number;
  passPercent: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  totalMarks: number;
  status: 'draft' | 'published';
  questions: Question[];
  createdAt: string | null;
  updatedAt: string | null;
}

export type AssessmentListItem = Omit<Assessment, 'questions'> & { questionCount: number };

export interface Attempt {
  id: string;
  attemptNo: number;
  status: 'in_progress' | 'submitted' | 'expired';
  startedAt: string;
  expiresAt: string | null;
  submittedAt: string | null;
  score: number;
  totalMarks: number;
  percent: number;
  passed: boolean;
  student: AdmissionStudent | null;
}
