import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { StudentsTable } from '@/features/students/components/students-table';

export const metadata: Metadata = { title: 'Students' };

export default function StudentsPage() {
  return (
    <>
      <PageHeader title="Students" description="Search student accounts, review documents and manage access." />
      <Suspense>
        <StudentsTable />
      </Suspense>
    </>
  );
}
