'use client';

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CourseStatus, EnrollmentStatus } from '@/config/constants';
import { qk } from '@/lib/api/query-keys';
import { coursesApi } from './api';
import type { Assessment, CourseDetail, CourseListParams } from './types';

// ── Courses ──

export function useCourses(params: CourseListParams) {
  return useQuery({ queryKey: qk.courses.list(params), queryFn: () => coursesApi.list(params), placeholderData: keepPreviousData });
}

export function useCourse(id: string | null) {
  return useQuery({
    queryKey: qk.courses.detail(id ?? ''),
    queryFn: () => coursesApi.get(id!),
    enabled: Boolean(id),
    staleTime: 60_000, // carries a signed thumbnail URL
  });
}

/** Most course endpoints return the fresh course: store it and refresh the lists. */
function useCourseMutation<TVars>(courseId: string, fn: (vars: TVars) => Promise<CourseDetail>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (detail) => qc.setQueryData(qk.courses.detail(courseId), detail),
    onError: () => void qc.invalidateQueries({ queryKey: qk.courses.detail(courseId) }),
    onSettled: () => void qc.invalidateQueries({ queryKey: qk.courses.lists }),
  });
}

export function useSaveCourse(id: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: object) => (id ? coursesApi.update(id, body) : coursesApi.create(body)),
    onSuccess: (detail) => {
      qc.setQueryData(qk.courses.detail(detail.id), detail);
      void qc.invalidateQueries({ queryKey: qk.courses.lists });
    },
  });
}

export const useSetCourseStatus = (id: string) => useCourseMutation(id, (status: CourseStatus) => coursesApi.setStatus(id, status));

export function useDeleteCourse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coursesApi.remove,
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.courses.lists }),
  });
}

// ── Curriculum ──

export function useSectionActions(courseId: string) {
  return {
    add: useCourseMutation(courseId, (title: string) => coursesApi.addSection(courseId, title)),
    rename: useCourseMutation(courseId, (v: { sectionId: string; title: string }) => coursesApi.renameSection(courseId, v.sectionId, v.title)),
    remove: useCourseMutation(courseId, (sectionId: string) => coursesApi.deleteSection(courseId, sectionId)),
    reorder: useCourseMutation(courseId, (sectionIds: string[]) => coursesApi.reorderSections(courseId, sectionIds)),
    reorderLessons: useCourseMutation(courseId, (v: { sectionId: string; lessonIds: string[] }) =>
      coursesApi.reorderLessons(courseId, v.sectionId, v.lessonIds),
    ),
  };
}

export function useLesson(id: string | null) {
  return useQuery({ queryKey: qk.courses.lesson(id ?? ''), queryFn: () => coursesApi.getLesson(id!), enabled: Boolean(id) });
}

/** Lesson endpoints return the lesson, not the course: refetch the course to update the curriculum. */
export function useSaveLesson(courseId: string, lessonId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: object) => (lessonId ? coursesApi.updateLesson(lessonId, body) : coursesApi.createLesson({ ...body, courseId })),
    onSuccess: (lesson) => qc.setQueryData(qk.courses.lesson(lesson.id), lesson),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.courses.detail(courseId) });
      void qc.invalidateQueries({ queryKey: qk.courses.lists });
    },
  });
}

export function useDeleteLesson(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coursesApi.deleteLesson,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.courses.detail(courseId) });
      void qc.invalidateQueries({ queryKey: qk.courses.lists });
    },
  });
}

// ── Learners ──

export function useLearners(courseId: string, params: { page: number; limit: number; status?: EnrollmentStatus }) {
  return useQuery({
    queryKey: qk.courses.learners(courseId, params),
    queryFn: () => coursesApi.learners(courseId, params),
    placeholderData: keepPreviousData,
  });
}

function useRefreshLearners(courseId: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['courses', 'learners', courseId] });
    void qc.invalidateQueries({ queryKey: qk.courses.detail(courseId) });
  };
}

export function useEnroll(courseId: string) {
  const refresh = useRefreshLearners(courseId);
  return useMutation({ mutationFn: (studentId: string) => coursesApi.enroll(studentId, courseId), onSuccess: refresh });
}

export function useCancelEnrollment(courseId: string) {
  const refresh = useRefreshLearners(courseId);
  return useMutation({ mutationFn: coursesApi.cancelEnrollment, onSettled: refresh });
}

export function useCertificate() {
  return useMutation({ mutationFn: coursesApi.certificate });
}

// ── Assessments ──

export function useAssessments(courseId: string) {
  return useQuery({ queryKey: qk.assessments.list(courseId), queryFn: () => coursesApi.assessments(courseId) });
}

export function useAssessment(id: string | null) {
  return useQuery({ queryKey: qk.assessments.detail(id ?? ''), queryFn: () => coursesApi.getAssessment(id!), enabled: Boolean(id) });
}

function useAssessmentMutation<TVars>(courseId: string, fn: (vars: TVars) => Promise<Assessment>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (a) => qc.setQueryData(qk.assessments.detail(a.id), a),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.assessments.list(courseId) });
      // Linking a quiz to a lesson changes the curriculum.
      void qc.invalidateQueries({ queryKey: qk.courses.detail(courseId) });
    },
  });
}

export const useSaveAssessment = (courseId: string, id: string | null) =>
  useAssessmentMutation(courseId, (body: object) =>
    id ? coursesApi.updateAssessment(id, body) : coursesApi.createAssessment({ ...body, courseId }),
  );

export const useSetAssessmentStatus = (courseId: string, id: string) =>
  useAssessmentMutation(courseId, (status: 'draft' | 'published') => coursesApi.setAssessmentStatus(id, status));

export function useDeleteAssessment(courseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: coursesApi.deleteAssessment,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.assessments.list(courseId) });
      void qc.invalidateQueries({ queryKey: qk.courses.detail(courseId) });
    },
  });
}

export function useAttempts(id: string, params: { page: number; limit: number }) {
  return useQuery({
    queryKey: qk.assessments.attempts(id, params),
    queryFn: () => coursesApi.attempts(id, params),
    placeholderData: keepPreviousData,
  });
}

/** Total per status (undefined = all) for the filter tabs; only the total is used, so the smallest page is requested. */
export function useCourseCounts(statuses: (CourseListParams['status'] | undefined)[], filters: Pick<CourseListParams, 'search'>) {
  return useQueries({
    queries: statuses.map((status) => {
      const params = { page: 1, limit: 1, ...filters, status };
      return { queryKey: qk.courses.list(params), queryFn: () => coursesApi.list(params), placeholderData: keepPreviousData };
    }),
    combine: (results) => results.map((r) => r.data?.meta.total),
  });
}
