'use client';

import { BellOff, CheckCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { parseAsBoolean, parseAsInteger, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { ErrorState } from '@/components/feedback/error-state';
import { EmptyState } from '@/components/feedback/empty-state';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMarkAllRead, useNotifications, useUnreadCount } from '../hooks';
import { NotificationItem } from './notification-item';

const LIMIT = 20;

export function NotificationsList() {
  const [q, setQ] = useQueryStates(
    { page: parseAsInteger.withDefault(1), unread: parseAsBoolean.withDefault(false) },
    { history: 'replace' },
  );
  const list = useNotifications({ page: q.page, limit: LIMIT, unread: q.unread || undefined });
  const unread = useUnreadCount();
  const markAll = useMarkAllRead();
  const meta = list.data?.meta;

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Updates about your account and the platform."
        actions={
          <Button
            variant="outline"
            disabled={!unread.data || markAll.isPending}
            onClick={() =>
              markAll.mutate(undefined, {
                onSuccess: (r) => toast.success(r.updated === 1 ? '1 notification marked as read' : `${r.updated} notifications marked as read`),
                onError: (e) => toast.error(errorText(e)),
              })
            }
          >
            <CheckCheck /> Mark all as read
          </Button>
        }
      />
      <Tabs value={q.unread ? 'unread' : 'all'} onValueChange={(v) => void setQ({ unread: v === 'unread' || null, page: null })}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="unread">
            Unread
            {Boolean(unread.data) && <span className="text-muted-foreground tabular">({unread.data})</span>}
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <Card className="overflow-hidden py-0">
        {list.isLoading ? (
          <div className="space-y-4 p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : list.data?.items.length ? (
          <ul className="divide-y">
            {list.data.items.map((n) => (
              <NotificationItem key={n.id} notification={n} />
            ))}
          </ul>
        ) : (
          <EmptyState icon={BellOff} title={q.unread ? "You're all caught up." : 'You have no notifications.'} />
        )}
      </Card>
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground tabular">Page {meta.page} of {meta.totalPages}</span>
          <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={meta.page <= 1} onClick={() => void setQ({ page: meta.page - 1 })}>
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next page"
            disabled={meta.page >= meta.totalPages}
            onClick={() => void setQ({ page: meta.page + 1 })}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </>
  );
}
