import { Check } from 'lucide-react';
import type { AdmissionStatus } from '@/config/constants';
import { cn } from '@/lib/utils';

const STEPS = ['Submitted', 'Review', 'Approved', 'Enrolled'];

/** How many steps are finished. Statuses that left the path (draft, rejected, withdrawn) have no entry. */
const DONE: Partial<Record<AdmissionStatus, number>> = {
  submitted: 1,
  under_review: 1,
  documents_required: 1,
  approved: 3,
  enrolled: 4,
};

/** Where the application stands on its way to enrolment. */
export function AdmissionProgress({ status }: { status: AdmissionStatus }) {
  const done = DONE[status];
  if (done === undefined) return null;

  return (
    <ol className="bg-muted/40 flex border-t px-5 py-4 sm:px-6" aria-label="Application progress">
      {STEPS.map((step, i) => {
        const finished = i < done;
        const current = i === done;
        return (
          <li
            key={step}
            aria-current={current ? 'step' : undefined}
            className={cn('flex flex-col gap-2 sm:flex-row sm:items-center', i < STEPS.length - 1 && 'flex-1')}
          >
            <span className="flex items-center gap-2 max-sm:w-full">
              <span
                className={cn(
                  'tabular flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  finished && 'bg-primary text-primary-foreground',
                  current && 'border-primary text-primary bg-card border-2',
                  !finished && !current && 'bg-card text-muted-foreground border',
                )}
              >
                {finished ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              {i < STEPS.length - 1 && (
                <span
                  className={cn('mr-2 h-0.5 flex-1 rounded-full sm:hidden', i < done - 1 ? 'bg-primary' : 'bg-border')}
                  aria-hidden
                />
              )}
            </span>
            <span
              className={cn(
                'text-xs sm:ml-2 sm:text-sm',
                finished || current ? 'font-medium' : 'text-muted-foreground',
              )}
            >
              {step}
              {finished && <span className="sr-only"> (done)</span>}
            </span>
            {i < STEPS.length - 1 && (
              <span
                className={cn(
                  'mx-4 hidden h-0.5 flex-1 rounded-full sm:block',
                  i < done - 1 ? 'bg-primary' : 'bg-border',
                )}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
