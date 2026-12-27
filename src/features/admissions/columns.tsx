'use client';

import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { StatusBadge } from '@/components/common/status-badge';
import { StudentCell } from '@/features/students/components/student-cell';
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
          {/* A real link, so the row also opens by keyboard or in a new tab. */}
          <Link
            href={`/admissions/${row.original.id}`}
            onClick={(e) => e.stopPropagation()}
            className="tabular hover:text-primary font-medium underline-offset-4 hover:underline"
          >
            {row.original.applicationNo}
          </Link>
          <p className="text-muted-foreground text-xs">Created {formatDate(row.original.createdAt)}</p>
        </div>
      ),
    },
    {
      id: 'student',
      header: 'Student',
      meta: { label: 'Student' },
      cell: ({ row }) => <StudentCell student={row.original.student} />,
    },
    {
      id: 'target',
      header: 'Applied for',
      meta: { label: 'Applied for' },
      cell: ({ row }) => {
        const a = row.original;
        return (
          <div className="max-w-64 min-w-44">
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
      cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} />,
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
