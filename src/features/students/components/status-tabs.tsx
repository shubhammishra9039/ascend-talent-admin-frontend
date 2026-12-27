'use client';

import { VERIFICATION_STATUSES, type VerificationStatus } from '@/config/constants';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useStudents } from '../hooks';
import type { StudentListParams } from '../types';

const LABELS: Record<VerificationStatus, string> = {
  pending: 'To review',
  verified: 'Verified',
  unverified: 'Unverified',
  rejected: 'Rejected',
};

/** The review queue comes first; the rest follow the backend's order. */
const ORDER = [...VERIFICATION_STATUSES].sort((a, b) => Number(b === 'pending') - Number(a === 'pending'));

type CountFilters = Pick<StudentListParams, 'search' | 'accountStatus'>;

/** Verification filter with live counts, which follow the search and account filters. */
export function StatusTabs({
  value,
  onChange,
  filters,
}: {
  value: VerificationStatus | null;
  onChange: (value: VerificationStatus | null) => void;
  filters: CountFilters;
}) {
  return (
    <div role="group" aria-label="Verification status" className="flex gap-6 overflow-x-auto px-5">
      <StatusTab label="All students" status={null} active={value === null} filters={filters} onSelect={onChange} />
      {ORDER.map((status) => (
        <StatusTab
          key={status}
          label={LABELS[status]}
          status={status}
          active={value === status}
          filters={filters}
          onSelect={onChange}
        />
      ))}
    </div>
  );
}

function StatusTab({
  label,
  status,
  active,
  filters,
  onSelect,
}: {
  label: string;
  status: VerificationStatus | null;
  active: boolean;
  filters: CountFilters;
  onSelect: (value: VerificationStatus | null) => void;
}) {
  // Only the total is used, so ask for the smallest page.
  const count = useStudents({ page: 1, limit: 1, ...filters, verificationStatus: status ?? undefined }).data?.meta
    .total;
  const waiting = status === 'pending' && Boolean(count);

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(status)}
      className={cn(
        'focus-visible:ring-ring/50 flex h-12 shrink-0 cursor-pointer items-center gap-2 border-b-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset',
        active ? 'border-primary text-primary' : 'text-muted-foreground hover:text-foreground border-transparent',
      )}
    >
      {label}
      {count !== undefined && (
        <span
          className={cn(
            'tabular rounded-full px-2 py-0.5 text-xs',
            waiting ? 'bg-warning/10 text-warning' : active ? 'bg-primary/10' : 'bg-muted',
          )}
        >
          {formatNumber(count)}
        </span>
      )}
    </button>
  );
}
