import { apiDelete, apiGet, apiGetPage, apiPatch, apiPost, apiPut } from '@/lib/api/client';
import type { CourseStatus, EnrollmentStatus } from '@/config/constants';
import type {
  Assessment,
  AssessmentListItem,
  Attempt,
  CourseDetail,
  CourseListItem,
  CourseListParams,
  Enrollment,
  Learner,
  Lesson,
} from './types';

const courses = '/admin/courses';
const title = (en: string) => ({ title: { en } });

export const coursesApi = {
  list: (params: CourseListParams) => apiGetPage<CourseListItem>(courses, params),
  get: (id: string) => apiGet<CourseDetail>(`${courses}/${id}`),
  create: (body: object) => apiPost<CourseDetail>(courses, body),
  update: (id: string, body: object) => apiPatch<CourseDetail>(`${courses}/${id}`, body),
  setStatus: (id: string, status: CourseStatus) => apiPatch<CourseDetail>(`${courses}/${id}/status`, { status }),
  remove: (id: string) => apiDelete<unknown>(`${courses}/${id}`),

  addSection: (id: string, en: string) => apiPost<CourseDetail>(`${courses}/${id}/sections`, title(en)),
  renameSection: (id: string, sectionId: string, en: string) => apiPatch<CourseDetail>(`${courses}/${id}/sections/${sectionId}`, title(en)),
  deleteSection: (id: string, sectionId: string) => apiDelete<CourseDetail>(`${courses}/${id}/sections/${sectionId}`),
  reorderSections: (id: string, sectionIds: string[]) => apiPut<CourseDetail>(`${courses}/${id}/sections/order`, { sectionIds }),
  reorderLessons: (id: string, sectionId: string, lessonIds: string[]) =>
    apiPut<CourseDetail>(`${courses}/${id}/sections/${sectionId}/lessons/order`, { lessonIds }),

  getLesson: (id: string) => apiGet<Lesson>(`/admin/lessons/${id}`),
  createLesson: (body: object) => apiPost<Lesson>('/admin/lessons', body),
  updateLesson: (id: string, body: object) => apiPatch<Lesson>(`/admin/lessons/${id}`, body),
  deleteLesson: (id: string) => apiDelete<unknown>(`/admin/lessons/${id}`),

  learners: (id: string, params: { page: number; limit: number; status?: EnrollmentStatus }) =>
    apiGetPage<Learner>(`${courses}/${id}/learners`, params),
  enroll: (studentId: string, courseId: string) => apiPost<Enrollment>('/admin/enrollments', { studentId, courseId }),
  cancelEnrollment: (enrollmentId: string) => apiPost<Enrollment>(`/admin/enrollments/${enrollmentId}/cancel`),
  certificate: (enrollmentId: string) => apiGet<{ url: string; certificateNo: string | null }>(`/admin/enrollments/${enrollmentId}/certificate`),

  assessments: (courseId: string) => apiGetPage<AssessmentListItem>('/admin/assessments', { courseId, page: 1, limit: 100 }),
  getAssessment: (id: string) => apiGet<Assessment>(`/admin/assessments/${id}`),
  createAssessment: (body: object) => apiPost<Assessment>('/admin/assessments', body),
  updateAssessment: (id: string, body: object) => apiPatch<Assessment>(`/admin/assessments/${id}`, body),
  setAssessmentStatus: (id: string, status: 'draft' | 'published') => apiPatch<Assessment>(`/admin/assessments/${id}/status`, { status }),
  deleteAssessment: (id: string) => apiDelete<unknown>(`/admin/assessments/${id}`),
  attempts: (id: string, params: { page: number; limit: number }) => apiGetPage<Attempt>(`/admin/assessments/${id}/attempts`, params),
};
