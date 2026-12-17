'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { StatusBadge } from '@/components/common/status-badge';
import { label, STATUS_LABELS } from '@/config/labels';
import { formatDate, formatRelative } from '@/lib/format';
import type { AdmissionListItem } from './types';

export function admissionColumns({ withStudent = true } = {}): ColumnDef<AdmissionListItem, unknown>[] {
  const cols: ColumnDef<AdmissionListItem, unknown>[] = [
    {
      id: 'application',
      header: 'Application',
      enableHiding: false,
      meta: { label: 'Application' },
      cell: ({ row }) => (
        <div className="min-w-32">
          <p className="tabular font-medium">{row.original.applicationNo}</p>
          <p className="text-muted-foreground text-xs">Created {formatDate(row.original.createdAt)}</p>
        </div>
      ),
    },
    {
      id: 'student',
      header: 'Student',
      meta: { label: 'Student' },
      cell: ({ row }) => {
        const s = row.original.student;
        if (!s) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="min-w-40">
            <p className="truncate font-medium">{s.name || '—'}</p>
            <p className="text-muted-foreground tabular text-xs">{s.studentCode}</p>
          </div>
        );
      },
    },
    {
      id: 'target',
      header: 'Applied for',
      meta: { label: 'Applied for' },
      cell: ({ row }) => {
        const a = row.original;
        return (
          <div className="max-w-72 min-w-48">
            <p className="truncate">{a.targetTitle.en}</p>
            <p className="text-muted-foreground truncate text-xs">
              {[a.targetType === 'degree' ? 'Degree' : 'Program', a.specialization, a.intake].filter(Boolean).join(' · ')}
            </p>
          </div>
        );
      },
    },
    {
      id: 'status',
      header: 'Status',
      meta: { label: 'Status' },
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'paymentStatus',
      header: 'Payment',
      meta: { label: 'Payment' },
      cell: ({ row }) => <span className="text-sm">{label(STATUS_LABELS, row.original.paymentStatus)}</span>,
    },
    {
      id: 'assignedTo',
      header: 'Reviewer',
      meta: { label: 'Reviewer' },
      cell: ({ row }) =>
        row.original.assignedTo ? (
          <span className="text-sm">{row.original.assignedTo.name}</span>
        ) : (
          <span className="text-muted-foreground text-sm">Unassigned</span>
        ),
    },
    {
      id: 'submittedAt',
      header: 'Submitted',
      meta: { label: 'Submitted' },
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm" title={row.original.submittedAt ?? undefined}>
          {row.original.submittedAt ? formatRelative(row.original.submittedAt) : 'Not submitted'}
        </span>
      ),
    },
  ];
  return withStudent ? cols : cols.filter((c) => c.id !== 'student');
}
