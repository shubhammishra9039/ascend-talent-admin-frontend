'use client';

import { Wallet } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { Card } from '@/components/ui/card';
import { paymentColumns } from '../columns';
import { usePayments } from '../hooks';

export function StudentPayments({ studentId }: { studentId: string }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const list = usePayments({ studentId, page, limit });
  const columns = useMemo(() => paymentColumns({ withStudent: false }), []);
  return (
    <Card className="py-0">
      <DataTable
        tableId="student-payments"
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
        onRowClick={(row) => router.push(`/payments/${row.id}`)}
        getRowId={(row) => row.id}
        empty={<EmptyState icon={Wallet} title="No payments" description="This student hasn't made any payments." />}
      />
    </Card>
  );
}
