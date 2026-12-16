'use client';

import { useRouter } from 'next/navigation';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useMarkRead } from '../hooks';
import type { Notification } from '../types';

/** Where a notification leads inside the admin panel, based on its data payload. */
function targetHref(n: Notification): string | null {
  const studentId = n.data.studentId;
  if (typeof studentId === 'string') return `/students/${studentId}`;
  return null;
}

export function NotificationItem({
  notification: n,
  compact,
  onNavigate,
}: {
  notification: Notification;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const markRead = useMarkRead();
  const href = targetHref(n);

  const open = () => {
    if (!n.read) markRead.mutate(n.id);
    if (href) {
      onNavigate?.();
      router.push(href);
    }
  };

  return (
    <li>
      <button
        type="button"
        onClick={open}
        className={cn(
          'hover:bg-muted/60 flex w-full gap-3 px-4 text-left transition-colors',
          compact ? 'py-3' : 'py-4',
          !n.read && 'bg-primary/5',
        )}
      >
        <span
          className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-primary')}
          aria-hidden
        />
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className={cn('block text-sm', !n.read && 'font-medium')}>{n.title.en}</span>
          <span className={cn('text-muted-foreground block text-sm', compact && 'line-clamp-2')}>
            {n.body.en}
          </span>
          <span className="text-muted-foreground block text-xs">{formatRelative(n.createdAt)}</span>
        </span>
      </button>
    </li>
  );
}
