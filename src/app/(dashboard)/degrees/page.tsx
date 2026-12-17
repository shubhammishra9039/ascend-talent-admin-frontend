import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader } from '@/components/common/page-header';
import { Button } from '@/components/ui/button';
import { CatalogTable } from '@/features/catalog/components/catalog-table';

export const metadata: Metadata = { title: 'Degrees' };

export default function DegreesPage() {
  return (
    <>
      <PageHeader
        title="Degrees"
        description="University degrees students can apply to from the app."
        actions={
          <Button asChild>
            <Link href="/degrees/new">
              <Plus /> New degree
            </Link>
          </Button>
        }
      />
      <Suspense>
        <CatalogTable kind="degree" />
      </Suspense>
    </>
  );
}
