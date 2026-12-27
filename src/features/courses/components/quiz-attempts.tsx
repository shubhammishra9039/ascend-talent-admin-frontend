'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { ClipboardList } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { StatusBadge } from '@/components/common/status-badge';
import { DataTable } from '@/components/data-table/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';
import { useAttempts } from '../hooks';
import type { Attempt } from '../types';

const columns: ColumnDef<Attempt, unknown>[] = [
  {
    id: 'student',
    header: 'Student',
    enableHiding: false,
    meta: { label: 'Student' },
    cell: ({ row }) => {
      const s = row.original.student;
      return s ? (
        <Link href={`/students/${s.id}`} className="block hover:underline">
          <p className="font-medium">{s.name || s.studentCode}</p>
          <p className="text-muted-foreground tabular text-xs">{s.studentCode}</p>
        </Link>
      ) : (
        '—'
      );
    },
  },
  { id: 'attemptNo', header: 'Attempt', meta: { label: 'Attempt' }, cell: ({ row }) => <span className="tabular">#{row.original.attemptNo}</span> },
  {
    id: 'score',
    header: 'Score',
    meta: { label: 'Score' },
    cell: ({ row }) => {
      const a = row.original;
      if (a.status !== 'submitted') return <StatusBadge status={a.status} />;
      return (
        <div className="flex items-center gap-2">
          <span className="tabular">
            {a.score}/{a.totalMarks} ({Math.round(a.percent)}%)
          </span>
          <Badge variant="outline" className={a.passed ? 'text-success border-success/30' : 'text-destructive border-destructive/30'}>
            {a.passed ? 'Passed' : 'Failed'}
          </Badge>
        </div>
      );
    },
  },
  {
    id: 'submittedAt',
    header: 'Submitted',
    meta: { label: 'Submitted' },
    cell: ({ row }) => <span className="text-muted-foreground text-sm">{formatDateTime(row.original.submittedAt ?? row.original.startedAt)}</span>,
  },
];

export function QuizAttempts({ quizId }: { quizId: string }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const list = useAttempts(quizId, { page, limit });
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold">Attempts</h2>
      <Card className="py-0">
        <DataTable
          tableId="quiz-attempts"
          columns={columns}
          data={list.data?.items}
          meta={list.data?.meta}
          isLoading={list.isLoading}
          isFetching={list.isFetching}
          error={list.error}
          onRetry={() => void list.refetch()}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
          getRowId={(row) => row.id}
          empty={<EmptyState icon={ClipboardList} title="No attempts yet" />}
        />
      </Card>
    </section>
  );
}
