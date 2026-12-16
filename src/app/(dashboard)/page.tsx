import type { Metadata } from 'next';
import { HomeOverview } from '@/features/dashboard/components/home-overview';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return <HomeOverview />;
}
