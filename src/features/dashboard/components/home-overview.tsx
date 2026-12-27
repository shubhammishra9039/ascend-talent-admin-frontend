'use client';

import { Bell, ChevronRight, CircleCheck, FileCheck2, FileClock, FileStack, type LucideIcon, UserPlus, Users } from 'lucide-react';
import Link from 'next/link';
import { StatCard, type StatTone } from '@/components/common/stat-card';
import { StatusBadge } from '@/components/common/status-badge';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdmissions } from '@/features/admissions/hooks';
import { useUnreadCount } from '@/features/notifications/hooks';
import { usePayments } from '@/features/payments/hooks';
import { useStudents } from '@/features/students/hooks';
import { formatNumber, formatRelative, initials } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';

/** Work queues are amber only while something is waiting; an empty queue stays quiet. */
function queue(count: number | undefined, waitingHint: string): { tone: StatTone; hint: string } {
  return count ? { tone: 'warning', hint: waitingHint } : { tone: 'neutral', hint: 'All caught up' };
}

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

      <div className="grid grid-cols-2 gap-3 max-xl:*:first:col-span-2 sm:gap-4 xl:grid-cols-5">
        <StatCard
          label="Total students"
          value={n(total.data?.meta.total)}
          icon={Users}
          hint="Registered accounts"
          href="/students"
          loading={total.isLoading}
          error={total.isError}
        />
        <StatCard
          label="Awaiting review"
          value={n(pending.data?.meta.total)}
          icon={FileClock}
          {...queue(pending.data?.meta.total, 'Students to verify')}
          href="/students?verification=pending&sort=oldest"
          loading={pending.isLoading}
          error={pending.isError}
        />
        <StatCard
          label="New applications"
          value={n(newApplications.data?.meta.total)}
          icon={FileStack}
          {...queue(newApplications.data?.meta.total, 'Ready to review')}
          href="/admissions?status=submitted&sort=oldest"
          loading={newApplications.isLoading}
          error={newApplications.isError}
        />
        <StatCard
          label="Offline proofs"
          value={n(offlineProofs.data?.meta.total)}
          icon={FileCheck2}
          {...queue(offlineProofs.data?.meta.total, 'Payments to verify')}
          href="/payments?channel=offline&status=pending"
          loading={offlineProofs.isLoading}
          error={offlineProofs.isError}
        />
        <StatCard
          label="Notifications"
          value={n(unread.data)}
          icon={Bell}
          tone={unread.data ? 'primary' : 'neutral'}
          hint={unread.data ? 'Unread' : 'All read'}
          href="/notifications"
          loading={unread.isLoading}
          error={unread.isError}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <StudentList
          title="Documents awaiting review"
          description="Oldest first"
          query={awaiting}
          emptyIcon={CircleCheck}
          emptyTitle="All caught up"
          emptyDescription="No documents are waiting. New uploads will appear here for review."
          viewAllHref="/students?verification=pending&sort=oldest"
          linkSuffix="?tab=documents"
        />
        <StudentList
          title="Newest students"
          description="Latest sign-ups from the app"
          query={recent}
          emptyIcon={UserPlus}
          emptyTitle="No students yet"
          emptyDescription="Students appear here as soon as they sign up in the app."
          viewAllHref="/students"
        />
      </div>
    </>
  );
}

function StudentList({
  title,
  description,
  query,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  viewAllHref,
  linkSuffix = '',
}: {
  title: string;
  description: string;
  query: ReturnType<typeof useStudents>;
  emptyIcon: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  viewAllHref: string;
  linkSuffix?: string;
}) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="gap-1 border-b px-5 py-4 [.border-b]:pb-4">
        <CardTitle className="text-base leading-6">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction className="self-center">
          <Button variant="outline" size="sm" asChild>
            <Link href={viewAllHref} aria-label={`View all: ${title}`}>
              View all
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col px-0">
        {query.isLoading ? (
          <div className="divide-y">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3">
                <Skeleton className="size-9 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-44" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <div className="p-5">
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          </div>
        ) : query.data?.items.length ? (
          <ul className="divide-y">
            {query.data.items.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/students/${s.id}${linkSuffix}`}
                  className="group hover:bg-muted/60 focus-visible:ring-ring flex items-center gap-3 px-5 py-3 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
                >
                  <Avatar className="size-9">
                    <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-medium">
                      {initials(s.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="text-muted-foreground tabular truncate text-xs">
                      {s.studentCode} · {formatRelative(s.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={s.verificationStatus} />
                  <ChevronRight
                    aria-hidden
                    className="text-muted-foreground/60 group-hover:text-foreground size-4 shrink-0 transition-colors"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} className="flex-1 py-12" />
        )}
      </CardContent>
    </Card>
  );
}
