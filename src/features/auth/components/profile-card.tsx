'use client';

import { CalendarDays, Clock, Mail, Phone, type LucideIcon } from 'lucide-react';
import { ProfileBanner } from '@/components/common/profile-banner';
import { StatusBadge } from '@/components/common/status-badge';
import { Card } from '@/components/ui/card';
import { formatDate, formatDateTime } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';

interface Detail {
  icon: LucideIcon;
  label: string;
  value: string;
  /** Only for contact details that exist. */
  verified?: boolean;
}

export function ProfileCard() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;
  const name = `${user.firstName} ${user.lastName}`.trim();

  const details: Detail[] = [
    {
      icon: Mail,
      label: 'Email',
      value: user.email ?? 'Not added',
      verified: user.email ? user.isEmailVerified : undefined,
    },
    {
      icon: Phone,
      label: 'Mobile',
      value: user.phone ?? 'Not added',
      verified: user.phone ? user.isPhoneVerified : undefined,
    },
    { icon: Clock, label: 'Last sign-in', value: formatDateTime(user.lastLoginAt) },
    { icon: CalendarDays, label: 'Account created', value: formatDate(user.createdAt) },
  ];

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <ProfileBanner name={name} subtitle={user.userType === 'admin' ? 'Administrator' : 'Student'} />

      <dl className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-4">
        {details.map(({ icon: Icon, label, value, verified }) => (
          <div key={label} className="flex min-w-0 gap-3">
            <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-hidden />
            <div className="min-w-0">
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="mt-1 text-sm font-medium wrap-anywhere">
                {value}
                {verified !== undefined && (
                  <StatusBadge status={verified ? 'verified' : 'unverified'} className="mt-1.5 flex" />
                )}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </Card>
  );
}
