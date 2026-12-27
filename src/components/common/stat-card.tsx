import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export type StatTone = 'primary' | 'warning' | 'danger' | 'success' | 'neutral';

const TONE_CLASS: Record<StatTone, string> = {
  primary: 'bg-primary/10 text-primary ring-primary/15',
  warning: 'bg-warning/10 text-warning ring-warning/20',
  danger: 'bg-destructive/10 text-destructive ring-destructive/15',
  success: 'bg-success/10 text-success ring-success/15',
  neutral: 'bg-muted text-muted-foreground ring-border',
};

export function StatCard({
  label,
  value,
  icon: Icon,
  href,
  hint,
  loading,
  error,
  tone = 'primary',
}: {
  label: string;
  value: React.ReactNode;
  icon: LucideIcon;
  href?: string;
  hint?: string;
  loading?: boolean;
  /** The figure could not be loaded: shows a dash instead of a misleading zero. */
  error?: boolean;
  tone?: StatTone;
}) {
  const hintText = error ? "Couldn't load" : hint;

  const body = (
    <Card
      className={cn(
        'h-full py-0 transition-[border-color,box-shadow] duration-200',
        href && 'group-hover:border-primary/40 group-hover:shadow-md',
      )}
    >
      <CardContent className="flex h-full flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between">
          <div
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset',
              TONE_CLASS[error ? 'neutral' : tone],
            )}
          >
            <Icon className="size-5" aria-hidden />
          </div>
          {href && (
            <ArrowUpRight
              aria-hidden
              className="text-muted-foreground/60 group-hover:text-primary size-4 transition-colors"
            />
          )}
        </div>
        <p className="mt-4 text-sm font-medium">{label}</p>
        {loading ? (
          <Skeleton className="mt-1 h-9 w-20" />
        ) : (
          <p className="tabular mt-1 text-[1.75rem] leading-9 font-semibold tracking-tight">{error ? '—' : value}</p>
        )}
        {loading && hint !== undefined ? (
          <Skeleton className="mt-1 h-4 w-24" />
        ) : (
          hintText && <p className="text-muted-foreground mt-1 text-xs">{hintText}</p>
        )}
      </CardContent>
    </Card>
  );
  return href ? (
    <Link
      href={href}
      className="group focus-visible:ring-ring block rounded-xl focus-visible:ring-2 focus-visible:outline-none"
    >
      {body}
    </Link>
  ) : (
    body
  );
}
