import { apiDelete, apiGet, apiPost } from '@/lib/api/client';
import type { LoginResponse, Session, User } from './types';

export const authApi = {
  login: (body: { email: string; password: string }) => apiPost<LoginResponse>('/admin/auth/login', body),
  logout: () => apiPost<{ message: string }>('/admin/auth/logout'),
  logoutAll: () => apiPost<{ revokedSessions: number }>('/auth/logout-all'),
  forgotPassword: (identifier: string) => apiPost<{ sentTo: string }>('/admin/auth/password/forgot', { identifier }),
  resetPassword: (body: { identifier: string; otp: string; newPassword: string }) =>
    apiPost<{ message: string }>('/admin/auth/password/reset', body),
  me: () => apiGet<User>('/auth/me'),
  sessions: () => apiGet<Session[]>('/auth/sessions'),
  endSession: (id: string) => apiDelete<unknown>(`/auth/sessions/${id}`),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiPost<{ message: string }>('/auth/password/change', body),
};
