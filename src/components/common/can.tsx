'use client';

import { can, type Permission } from '@/lib/permissions';
import { useAuthStore } from '@/stores/auth-store';

/** Hides UI the admin may not use. The backend still enforces every rule. */
export function Can({ permission, children }: { permission: Permission; children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  return can(user, permission) ? <>{children}</> : null;
}
