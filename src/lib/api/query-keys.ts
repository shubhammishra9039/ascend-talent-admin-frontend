import type { StudentListParams } from '@/features/students/types';

/** Query key factories — one place to see (and invalidate) everything the panel caches. */
export const qk = {
  auth: {
    me: ['auth', 'me'] as const,
    sessions: ['auth', 'sessions'] as const,
  },
  students: {
    all: ['students'] as const,
    lists: ['students', 'list'] as const,
    list: (params: StudentListParams) => ['students', 'list', params] as const,
    detail: (id: string) => ['students', 'detail', id] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (params: { page: number; limit: number; unread?: boolean }) => ['notifications', 'list', params] as const,
    unreadCount: ['notifications', 'unread-count'] as const,
  },
  files: {
    url: (fileId: string) => ['files', 'url', fileId] as const,
  },
};
