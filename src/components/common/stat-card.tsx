import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function StatCard({
  label,
  value,
  icon: Icon,
  href,
  hint,
  loading,
  tone = 'primary',
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  href?: string;
  hint?: string;
  loading?: boolean;
  tone?: 'primary' | 'warning' | 'danger' | 'success';
}) {
  const toneClass = {
    primary: 'bg-primary/10 text-primary',
    warning: 'bg-warning/10 text-warning',
    danger: 'bg-destructive/10 text-destructive',
    success: 'bg-success/10 text-success',
  }[tone];

  const body = (
    <Card className={cn('py-0 transition-colors', href && 'hover:border-primary/40')}>
      <CardContent className="flex items-start justify-between gap-4 p-5">
        <div className="space-y-1">
          <p className="text-muted-foreground text-sm">{label}</p>
          {loading ? <Skeleton className="h-8 w-16" /> : <p className="tabular text-2xl font-semibold">{value}</p>}
          {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
        </div>
        <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', toneClass)}>
          <Icon className="size-5" />
        </div>
      </CardContent>
    </Card>
  );
  return href ? (
    <Link href={href} className="focus-visible:ring-ring rounded-xl focus-visible:ring-2 focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  );
}
