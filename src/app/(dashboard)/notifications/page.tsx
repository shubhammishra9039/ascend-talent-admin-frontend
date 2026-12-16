import type { Metadata } from 'next';
import { Suspense } from 'react';
import { NotificationsList } from '@/features/notifications/components/notifications-list';

export const metadata: Metadata = { title: 'Notifications' };

export default function NotificationsPage() {
  return (
    <Suspense>
      <NotificationsList />
    </Suspense>
  );
}
