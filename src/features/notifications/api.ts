import { apiGet, apiGetPage, apiPatch } from '@/lib/api/client';
import type { Notification } from './types';

export const notificationsApi = {
  list: (params: { page: number; limit: number; unread?: boolean }) =>
    apiGetPage<Notification>('/notifications', params),
  unreadCount: () => apiGet<{ unread: number }>('/notifications/unread-count'),
  markRead: (id: string) => apiPatch<Notification>(`/notifications/${id}/read`),
  markAllRead: () => apiPatch<{ updated: number }>('/notifications/read-all'),
};
