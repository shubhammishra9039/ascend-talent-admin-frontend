import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface FilterTab<T extends string> {
  value: T | null;
  label: string;
  /** Hidden until loaded. */
  count?: number;
  /** A queue someone has to work through: its count turns amber while it is not empty. */
  queue?: boolean;
}

/** Underlined filter tabs with counts, for the top of a `card` DataTable. `null` means "no filter". */
export function FilterTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: FilterTab<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="scrollbar-hidden flex gap-6 overflow-x-auto border-b px-5">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value ?? 'all'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              'focus-visible:ring-ring/50 flex h-12 shrink-0 cursor-pointer items-center gap-2 border-b-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset',
              active ? 'border-primary text-primary' : 'text-muted-foreground hover:text-foreground border-transparent',
            )}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={cn(
                  'tabular rounded-full px-2 py-0.5 text-xs',
                  tab.queue && tab.count > 0 ? 'bg-warning/10 text-warning' : active ? 'bg-primary/10' : 'bg-muted',
                )}
              >
                {formatNumber(tab.count)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
