'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/lib/api/query-keys';
import { studentsApi } from './api';
import type { StudentListParams } from './types';

export function useStudents(params: StudentListParams) {
  return useQuery({
    queryKey: qk.students.list(params),
    queryFn: () => studentsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useStudent(id: string) {
  return useQuery({ queryKey: qk.students.detail(id), queryFn: () => studentsApi.detail(id) });
}

export function useSetStudentBlocked(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { blocked: boolean; reason?: string }) => studentsApi.setBlocked(id, body),
    onSuccess: (detail) => {
      qc.setQueryData(qk.students.detail(id), detail);
      void qc.invalidateQueries({ queryKey: qk.students.lists });
    },
  });
}

/** Verify / reject wait for the server (no optimistic update): these are audited decisions. */
export function useReviewDocument(studentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { documentId: string; decision: 'verify' } | { documentId: string; decision: 'reject'; reason: string }) =>
      input.decision === 'verify'
        ? studentsApi.verifyDocument(input.documentId)
        : studentsApi.rejectDocument(input.documentId, input.reason),
    onSettled: () => {
      // Also on error: a 409 means someone else already reviewed it, so show the fresh state.
      void qc.invalidateQueries({ queryKey: qk.students.detail(studentId) });
      void qc.invalidateQueries({ queryKey: qk.students.lists });
      // Applications show the same documents.
      void qc.invalidateQueries({ queryKey: ['admissions', 'detail'] });
    },
  });
}
