import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { AdmissionsTable } from '@/features/admissions/components/admissions-table';

export const metadata: Metadata = { title: 'Admissions' };

export default function AdmissionsPage() {
  return (
    <>
      <PageHeader title="Admissions" description="Review applications for degrees and programs, request documents and decide." />
      <Suspense>
        <AdmissionsTable />
      </Suspense>
    </>
  );
}
