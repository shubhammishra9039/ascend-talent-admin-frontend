'use client';

import { PageHeader } from '@/components/common/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ChangePasswordCard } from '@/features/auth/components/change-password-card';
import { SessionsCard } from '@/features/auth/components/sessions-card';
import { formatDateTime } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';

export default function AccountPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  const rows: [string, string][] = [
    ['Name', `${user.firstName} ${user.lastName}`.trim()],
    ['Email', user.email ?? '—'],
    ['Mobile', user.phone ?? '—'],
    ['Last sign-in', formatDateTime(user.lastLoginAt)],
  ];

  return (
    <>
      <PageHeader title="My account" description="Your profile, password and signed-in devices." />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {rows.map(([label, value]) => (
              <div key={label} className="space-y-0.5">
                <dt className="text-muted-foreground text-xs">{label}</dt>
                <dd className="text-sm break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <ChangePasswordCard />
      <SessionsCard />
    </>
  );
}
