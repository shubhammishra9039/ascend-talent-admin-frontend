'use client';

import { FileStack } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { Card } from '@/components/ui/card';
import { admissionColumns } from '../columns';
import { useAdmissions } from '../hooks';

/** Applications of one student (student detail page). Drafts are not listed. */
export function StudentAdmissions({ studentId }: { studentId: string }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const list = useAdmissions({ studentId, page, limit, sort: 'newest' });
  const columns = useMemo(() => admissionColumns({ withStudent: false }), []);
  return (
    <Card className="py-0">
      <DataTable
        tableId="student-admissions"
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
        onRowClick={(row) => router.push(`/admissions/${row.id}`)}
        getRowId={(row) => row.id}
        empty={<EmptyState icon={FileStack} title="No applications" description="This student hasn't submitted any applications." />}
      />
    </Card>
  );
}
