import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { PaymentsTable } from '@/features/payments/components/payments-table';

export const metadata: Metadata = { title: 'Payments' };

export default function PaymentsPage() {
  return (
    <>
      <PageHeader title="Payments" description="Fee payments, offline proofs to verify, refunds and receipts." />
      <Suspense>
        <PaymentsTable />
      </Suspense>
    </>
  );
}
