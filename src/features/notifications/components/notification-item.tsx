'use client';

import { Bell, CreditCard, FileStack, FileText, Megaphone, MonitorPlay, UserRound, type LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useMarkRead } from '../hooks';
import type { Notification } from '../types';

/** Icon per backend notification type; anything unknown gets the bell. */
const TYPE_ICONS: Record<string, LucideIcon> = {
  account: UserRound,
  document: FileText,
  admission: FileStack,
  payment: CreditCard,
  course: MonitorPlay,
  promo: Megaphone,
};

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
  const Icon = TYPE_ICONS[n.type] ?? Bell;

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
          'hover:bg-muted/60 focus-visible:ring-ring flex w-full gap-3 px-4 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
          compact ? 'py-3' : 'py-4',
          !n.read && 'bg-primary/5 hover:bg-primary/10',
        )}
      >
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg',
            n.read ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary',
          )}
          aria-hidden
        >
          <Icon className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className={cn('block text-sm', n.read ? 'text-foreground/80' : 'font-semibold')}>{n.title.en}</span>
          <span className={cn('text-muted-foreground block text-sm', compact && 'line-clamp-2')}>
            {n.body.en}
          </span>
          <span className="text-muted-foreground block pt-0.5 text-xs">{formatRelative(n.createdAt)}</span>
        </span>
        {!n.read && (
          <span className="bg-primary mt-1.5 size-2 shrink-0 rounded-full">
            <span className="sr-only">Unread</span>
          </span>
        )}
      </button>
    </li>
  );
}
