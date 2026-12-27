import type { Metadata } from 'next';
import { PageHeader } from '@/components/common/page-header';
import { ChangePasswordCard } from '@/features/auth/components/change-password-card';
import { ProfileCard } from '@/features/auth/components/profile-card';
import { SessionsCard } from '@/features/auth/components/sessions-card';

export const metadata: Metadata = { title: 'My account' };

export default function Page() {
  return (
    <>
      <PageHeader title="My account" description="Your profile, password and signed-in devices." />
      <ProfileCard />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <ChangePasswordCard />
        <SessionsCard />
      </div>
    </>
  );
}
