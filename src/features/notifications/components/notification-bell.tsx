'use client';

import { ArrowRight, Bell, BellOff, CheckCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { useMarkAllRead, useNotifications, useUnreadCount } from '../hooks';
import { NotificationItem } from './notification-item';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const unread = useUnreadCount();
  const latest = useNotifications({ page: 1, limit: 8 });
  const markAll = useMarkAllRead();
  const count = unread.data ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="data-[state=open]:bg-accent data-[state=open]:text-accent-foreground relative" aria-label={`Notifications, ${count} unread`}>
          <Bell />
          {count > 0 && (
            <span className="bg-destructive tabular absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white">
              {count > 99 ? '99+' : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={16}
        className="flex max-h-(--radix-popover-content-available-height) w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl p-0 shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b py-3 pr-2 pl-4">
          <div className="flex items-center gap-2">
            <p className="font-semibold">Notifications</p>
            {count > 0 && (
              <span className="bg-primary/10 text-primary tabular rounded-full px-2 py-0.5 text-xs font-medium">
                {count} unread
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-primary hover:text-primary h-8 text-xs"
            disabled={count === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck /> Mark all read
          </Button>
        </div>
        <div className="scrollbar-hidden max-h-96 min-h-0 overflow-y-auto overscroll-contain">
          {latest.isLoading ? (
            <div className="divide-y">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex gap-3 px-4 py-3">
                  <Skeleton className="size-9 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-2/5" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : latest.isError ? (
            <EmptyState
              icon={BellOff}
              title="Couldn't load notifications"
              className="py-10"
              action={
                <Button variant="outline" size="sm" onClick={() => void latest.refetch()}>
                  Try again
                </Button>
              }
            />
          ) : latest.data?.items.length ? (
            <ul className="divide-y">
              {latest.data.items.map((n) => (
                <NotificationItem key={n.id} notification={n} compact onNavigate={() => setOpen(false)} />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Bell}
              title="No notifications yet"
              description="Updates about students, applications and payments will show up here."
              className="py-10"
            />
          )}
        </div>
        <div className="shrink-0 border-t p-2">
          <Button variant="ghost" size="sm" className="w-full" asChild>
            <Link href="/notifications" onClick={() => setOpen(false)}>
              View all notifications <ArrowRight />
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
