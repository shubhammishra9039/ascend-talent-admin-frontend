'use client';

import { Bell, FileCheck2, FileClock, FileStack, Users } from 'lucide-react';
import Link from 'next/link';
import { StatCard } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdmissions } from '@/features/admissions/hooks';
import { useUnreadCount } from '@/features/notifications/hooks';
import { usePayments } from '@/features/payments/hooks';
import { useStudents } from '@/features/students/hooks';
import { formatNumber, formatRelative } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Home page: only figures the backend can already give (via list totals).
 * Replaced by the full analytics dashboard when /admin/reports/overview exists (Phase E).
 */
export function HomeOverview() {
  const user = useAuthStore((s) => s.user);

  const total = useStudents({ page: 1, limit: 1 });
  const pending = useStudents({ page: 1, limit: 1, verificationStatus: 'pending' });
  const newApplications = useAdmissions({ page: 1, limit: 1, status: 'submitted' });
  const unread = useUnreadCount();
  const offlineProofs = usePayments({ page: 1, limit: 1, channel: 'offline', status: 'pending' });
  const awaiting = useStudents({ page: 1, limit: 6, verificationStatus: 'pending', sort: 'oldest' });
  const recent = useStudents({ page: 1, limit: 6, sort: 'newest' });

  const n = (v: number | undefined) => formatNumber(v ?? 0);

  return (
    <>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {user?.firstName}</h1>
        <p className="text-muted-foreground text-sm">Here&apos;s what needs your attention today.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total students" value={n(total.data?.meta.total)} icon={Users} href="/students" loading={total.isLoading} />
        <StatCard
          label="Awaiting verification"
          value={n(pending.data?.meta.total)}
          icon={FileClock}
          tone="warning"
          href="/students?verification=pending&sort=oldest"
          loading={pending.isLoading}
        />
        <StatCard
          label="New applications"
          value={n(newApplications.data?.meta.total)}
          icon={FileStack}
          tone="warning"
          href="/admissions?status=submitted&sort=oldest"
          loading={newApplications.isLoading}
        />
        <StatCard
          label="Offline proofs to verify"
          value={n(offlineProofs.data?.meta.total)}
          icon={FileCheck2}
          tone="warning"
          href="/payments?channel=offline&status=pending"
          loading={offlineProofs.isLoading}
        />
        <StatCard label="Unread notifications" value={n(unread.data)} icon={Bell} href="/notifications" loading={unread.isLoading} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <StudentList
          title="Documents awaiting review"
          query={awaiting}
          emptyTitle="No documents waiting. All caught up!"
          viewAllHref="/students?verification=pending&sort=oldest"
          linkSuffix="?tab=documents"
        />
        <StudentList title="Newest students" query={recent} emptyTitle="No students have signed up yet." viewAllHref="/students" />
      </div>
    </>
  );
}

function StudentList({
  title,
  query,
  emptyTitle,
  viewAllHref,
  linkSuffix = '',
}: {
  title: string;
  query: ReturnType<typeof useStudents>;
  emptyTitle: string;
  viewAllHref: string;
  linkSuffix?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">{title}</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href={viewAllHref}>View all</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {query.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.data?.items.length ? (
          <ul className="divide-y">
            {query.data.items.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/students/${s.id}${linkSuffix}`}
                  className="hover:bg-muted/60 -mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="text-muted-foreground tabular text-xs">
                      {s.studentCode} · {formatRelative(s.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={s.verificationStatus} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={emptyTitle} className="py-8" />
        )}
      </CardContent>
    </Card>
  );
}
