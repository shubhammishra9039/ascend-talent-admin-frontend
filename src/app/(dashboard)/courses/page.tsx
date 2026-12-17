import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { CoursesTable } from '@/features/courses/components/courses-table';

export const metadata: Metadata = { title: 'Courses' };

export default function CoursesPage() {
  return (
    <>
      <PageHeader
        title="Courses"
        description="Online courses students learn in the app: lessons, quizzes and certificates."
        actions={
          <Button asChild>
            <Link href="/courses/new">
              <Plus /> New course
            </Link>
          </Button>
        }
      />
      <Suspense>
        <CoursesTable />
      </Suspense>
    </>
  );
}
