'use client';

import type { ColumnDef } from '@tanstack/react-table';
import Link from 'next/link';
import { StatusBadge } from '@/components/common/status-badge';
import { label, OFFLINE_MODE_LABELS, PAYMENT_CHANNEL_LABELS, PAYMENT_PURPOSE_LABELS } from '@/config/labels';
import { StudentCell } from '@/features/students/components/student-cell';
import { formatDate, formatINR } from '@/lib/format';
import type { PaymentListItem } from './types';

export function paymentColumns({ withStudent = true } = {}): ColumnDef<PaymentListItem, unknown>[] {
  const cols: ColumnDef<PaymentListItem, unknown>[] = [
    {
      id: 'payment',
      header: 'Payment',
      enableHiding: false,
      meta: { label: 'Payment' },
      cell: ({ row }) => (
        <div className="min-w-32">
          {/* A real link, so the row also opens by keyboard or in a new tab. */}
          <Link
            href={`/payments/${row.original.id}`}
            onClick={(e) => e.stopPropagation()}
            className="tabular hover:text-primary font-medium underline-offset-4 hover:underline"
          >
            {row.original.paymentNo}
          </Link>
          <p className="text-muted-foreground text-xs">{formatDate(row.original.createdAt)}</p>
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
      id: 'for',
      header: 'For',
      meta: { label: 'For' },
      cell: ({ row }) => (
        <div className="max-w-64 min-w-40">
          <p className="truncate">{row.original.reference.label ?? '—'}</p>
          <p className="text-muted-foreground text-xs">{label(PAYMENT_PURPOSE_LABELS, row.original.purpose)}</p>
        </div>
      ),
    },
    {
      id: 'channel',
      header: 'Channel',
      meta: { label: 'Channel' },
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="text-sm">
            <p>{label(PAYMENT_CHANNEL_LABELS, p.channel)}</p>
            {p.offlineProof && <p className="text-muted-foreground text-xs">{label(OFFLINE_MODE_LABELS, p.offlineProof.mode)}</p>}
          </div>
        );
      },
    },
    {
      id: 'amount',
      header: () => <div className="pr-6 text-right">Amount</div>,
      meta: { label: 'Amount' },
      cell: ({ row }) => (
        <div className="tabular pr-6 text-right">
          <p className="font-semibold">{formatINR(row.original.amount)}</p>
          {row.original.refundedAmount > 0 && (
            <p className="text-muted-foreground text-xs">−{formatINR(row.original.refundedAmount)} refunded</p>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      meta: { label: 'Status' },
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'paidAt',
      header: 'Paid on',
      meta: { label: 'Paid on' },
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{row.original.paidAt ? formatDate(row.original.paidAt) : '—'}</span>,
    },
  ];
  return withStudent ? cols : cols.filter((c) => c.id !== 'student');
}
