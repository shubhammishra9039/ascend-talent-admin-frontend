import { Badge } from '@/components/ui/badge';
import { label, STATUS_LABELS } from '@/config/labels';
import { cn } from '@/lib/utils';

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** One colour map for every status enum in the panel. Unknown values fall back to neutral. */
const TONES: Record<string, Tone> = {
  active: 'success',
  verified: 'success',
  approved: 'success',
  paid: 'success',
  pending: 'warning',
  under_review: 'warning',
  documents_required: 'warning',
  submitted: 'info',
  unverified: 'neutral',
  inactive: 'neutral',
  draft: 'neutral',
  blocked: 'danger',
  rejected: 'danger',
  failed: 'danger',
  published: 'success',
  enrolled: 'success',
  archived: 'neutral',
  withdrawn: 'neutral',
  cancelled: 'neutral',
  unpaid: 'neutral',
  partial: 'info',
  created: 'info',
  refunded: 'warning',
  partially_refunded: 'warning',
  succeeded: 'success',
  completed: 'success',
  in_progress: 'info',
  expired: 'neutral',
};

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-muted text-muted-foreground border-transparent',
  info: 'bg-info/10 text-info border-info/20',
  success: 'bg-success/10 text-success border-success/20',
  warning: 'bg-warning/10 text-warning border-warning/20',
  danger: 'bg-destructive/10 text-destructive border-destructive/20',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = TONES[status] ?? 'neutral';
  return (
    <Badge variant="outline" className={cn('font-medium', TONE_CLASSES[tone], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {label(STATUS_LABELS, status)}
    </Badge>
  );
}
