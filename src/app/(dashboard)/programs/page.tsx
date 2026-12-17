import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { CatalogTable } from '@/features/catalog/components/catalog-table';

export const metadata: Metadata = { title: 'Programs' };

export default function ProgramsPage() {
  return (
    <>
      <PageHeader
        title="Programs"
        description="Skill programs, certifications and short courses students can apply to."
        actions={
          <Button asChild>
            <Link href="/programs/new">
              <Plus /> New program
            </Link>
          </Button>
        }
      />
      <Suspense>
        <CatalogTable kind="program" />
      </Suspense>
    </>
  );
}
