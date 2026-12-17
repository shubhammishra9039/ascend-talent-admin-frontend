/** Query key factories — one place to see (and invalidate) everything the panel caches. */
export const qk = {
  auth: {
    me: ['auth', 'me'] as const,
    sessions: ['auth', 'sessions'] as const,
  },
  students: {
    all: ['students'] as const,
    lists: ['students', 'list'] as const,
    list: (params: object) => ['students', 'list', params] as const,
    detail: (id: string) => ['students', 'detail', id] as const,
  },
  catalog: {
    all: (kind: string) => ['catalog', kind] as const,
    lists: (kind: string) => ['catalog', kind, 'list'] as const,
    list: (kind: string, params: object) => ['catalog', kind, 'list', params] as const,
    detail: (kind: string, id: string) => ['catalog', kind, 'detail', id] as const,
  },
  admissions: {
    all: ['admissions'] as const,
    lists: ['admissions', 'list'] as const,
    list: (params: object) => ['admissions', 'list', params] as const,
    detail: (id: string) => ['admissions', 'detail', id] as const,
  },
  payments: {
    all: ['payments'] as const,
    lists: ['payments', 'list'] as const,
    list: (params: object) => ['payments', 'list', params] as const,
    detail: (id: string) => ['payments', 'detail', id] as const,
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
