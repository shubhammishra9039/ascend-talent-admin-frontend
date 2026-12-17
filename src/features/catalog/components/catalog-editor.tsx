'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/common/page-header';
import { StatusBadge } from '@/components/common/status-badge';
import { ErrorState } from '@/components/feedback/error-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { CatalogKind } from '@/config/constants';
import { formatDateTime, formatRelative } from '@/lib/format';
import { useCatalogItem } from '../hooks';
import { CatalogActions } from './catalog-actions';
import { CatalogForm } from './catalog-form';

function BackLink({ kind }: { kind: CatalogKind }) {
  return (
    <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
      <Link href={kind === 'degree' ? '/degrees' : '/programs'}>
        <ArrowLeft /> All {kind === 'degree' ? 'degrees' : 'programs'}
      </Link>
    </Button>
  );
}

export function NewCatalogItem({ kind }: { kind: CatalogKind }) {
  return (
    <div className="space-y-4">
      <BackLink kind={kind} />
      <PageHeader title={`New ${kind}`} description="It is saved as a draft. Publish it when it is ready for students." />
      <CatalogForm kind={kind} />
    </div>
  );
}

export function EditCatalogItem({ kind, id }: { kind: CatalogKind; id: string }) {
  const router = useRouter();
  const item = useCatalogItem(kind, id);

  if (item.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-10 w-96" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (item.error || !item.data) {
    return (
      <div className="space-y-4">
        <BackLink kind={kind} />
        <ErrorState error={item.error} onRetry={() => void item.refetch()} />
      </div>
    );
  }

  const d = item.data;
  const title = d.title?.en ?? d.slug;
  return (
    <div className="space-y-4">
      <BackLink kind={kind} />
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <span className="truncate">{title}</span>
            <StatusBadge status={d.status} />
          </span>
        }
        description={
          <>
            Updated {formatRelative(d.updatedAt)}
            {d.publishedAt && <> · First published {formatDateTime(d.publishedAt)}</>}
            {d.status === 'published' && d.openIntakes.length === 0 && <> · No open intakes — students cannot apply</>}
          </>
        }
        actions={
          <CatalogActions
            kind={kind}
            variant="buttons"
            item={{ id: d.id, status: d.status, title }}
            onDeleted={() => router.replace(kind === 'degree' ? '/degrees' : '/programs')}
          />
        }
      />
      <CatalogForm kind={kind} initial={d} />
    </div>
  );
}
