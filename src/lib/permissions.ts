import type { User } from '@/features/auth/types';

/**
 * Permission keys follow the backend's future RBAC design: "resource:action" (BACKEND_PLAN.md §3.2).
 * RBAC is deferred in the backend, so today every admin can do everything. When roles arrive,
 * /auth/me will return permissions[] and only this function changes.
 */
export type Permission =
  | 'student:read'
  | 'student:block'
  | 'student:verify_document'
  | 'catalog:manage'
  | 'course:manage'
  | 'admission:read'
  | 'admission:manage'
  | 'payment:read'
  | 'payment:manage'
  | 'payment:refund'
  | 'notification:send'
  | 'setting:update';

export function can(user: User | null | undefined, permission: Permission): boolean {
  void permission; // checked individually once the backend sends permissions[]
  return user?.userType === 'admin' && user.status === 'active';
}
