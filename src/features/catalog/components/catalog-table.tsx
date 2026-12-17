'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { BookOpen, GraduationCap, SearchX, Star, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '@/components/common/status-badge';
import { DataTable } from '@/components/data-table/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CATALOG_STATUSES, PAGE_SIZES, type CatalogKind } from '@/config/constants';
import { DEGREE_LEVEL_LABELS, label, PROGRAM_TYPE_LABELS, STATUS_LABELS, STUDY_MODE_LABELS } from '@/config/labels';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { formatDate, formatINR, formatRelative } from '@/lib/format';
import { useCatalogList } from '../hooks';
import type { CatalogListItem } from '../types';
import { CatalogActions } from './catalog-actions';

const ALL = 'all';

function columns(kind: CatalogKind): ColumnDef<CatalogListItem, unknown>[] {
  return [
    {
      id: 'title',
      header: kind === 'degree' ? 'Degree' : 'Program',
      enableHiding: false,
      meta: { label: 'Title' },
      cell: ({ row }) => {
        const item = row.original;
        const sub =
          kind === 'degree'
            ? [label(DEGREE_LEVEL_LABELS, item.level ?? ''), item.university?.name].filter(Boolean).join(' · ')
            : [label(PROGRAM_TYPE_LABELS, item.type ?? ''), item.category].filter(Boolean).join(' · ');
        return (
          <div className="min-w-56">
            <p className="flex items-center gap-1.5 font-medium">
              {item.title?.en ?? item.slug}
              {item.isFeatured && <Star className="size-3.5 fill-amber-400 text-amber-400" aria-label="Featured" />}
            </p>
            <p className="text-muted-foreground truncate text-xs">{sub || item.slug}</p>
          </div>
        );
      },
    },
    {
      id: 'status',
      header: 'Status',
      meta: { label: 'Status' },
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'mode',
      header: 'Mode',
      meta: { label: 'Mode & duration' },
      cell: ({ row }) => (
        <div className="text-sm">
          <p>{label(STUDY_MODE_LABELS, row.original.mode)}</p>
          <p className="text-muted-foreground text-xs">{row.original.durationMonths} months</p>
        </div>
      ),
    },
    {
      id: 'fees',
      header: () => <div className="text-right">Fee</div>,
      meta: { label: 'Fee' },
      cell: ({ row }) => <div className="tabular text-right">{formatINR(row.original.fees.total)}</div>,
    },
    {
      id: 'nextIntake',
      header: 'Next intake',
      meta: { label: 'Next intake' },
      cell: ({ row }) => {
        const intake = row.original.nextIntake;
        if (!intake) return <span className="text-muted-foreground text-sm">None open</span>;
        return (
          <div className="text-sm">
            <p>{intake.name}</p>
            <p className="text-muted-foreground text-xs">
              {intake.applicationDeadline ? `Apply by ${formatDate(intake.applicationDeadline)}` : `Starts ${formatDate(intake.startDate)}`}
            </p>
          </div>
        );
      },
    },
    {
      id: 'updatedAt',
      header: 'Updated',
      meta: { label: 'Updated' },
      cell: ({ row }) => <span className="text-muted-foreground text-sm">{formatRelative(row.original.updatedAt)}</span>,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableHiding: false,
      cell: ({ row }) => (
        <div className="text-right">
          <CatalogActions
            kind={kind}
            variant="menu"
            item={{ id: row.original.id, status: row.original.status, title: row.original.title?.en ?? row.original.slug }}
          />
        </div>
      ),
    },
  ];
}

export function CatalogTable({ kind }: { kind: CatalogKind }) {
  const router = useRouter();
  const base = kind === 'degree' ? '/degrees' : '/programs';
  const plural = kind === 'degree' ? 'degrees' : 'programs';

  const [query, setQuery] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(20),
      search: parseAsString.withDefault(''),
      status: parseAsStringLiteral(CATALOG_STATUSES),
    },
    { history: 'replace' },
  );

  const [searchInput, setSearchInput] = useState(query.search);
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 400);
  useEffect(() => {
    if (debouncedSearch !== query.search) void setQuery({ search: debouncedSearch || null, page: null });
  }, [debouncedSearch, query.search, setQuery]);

  const limit = (PAGE_SIZES as readonly number[]).includes(query.limit) ? query.limit : 20;
  const list = useCatalogList(kind, {
    page: Math.max(1, query.page),
    limit,
    search: query.search || undefined,
    status: query.status ?? undefined,
  });
  const cols = useMemo(() => columns(kind), [kind]);
  const filtered = Boolean(query.search || query.status);

  const clearFilters = () => {
    setSearchInput('');
    void setQuery({ search: null, status: null, page: null });
  };

  return (
    <DataTable
      tableId={plural}
      columns={cols}
      data={list.data?.items}
      meta={list.data?.meta}
      isLoading={list.isLoading}
      isFetching={list.isFetching}
      error={list.error}
      onRetry={() => void list.refetch()}
      onPageChange={(page) => void setQuery({ page })}
      onLimitChange={(next) => void setQuery({ limit: next, page: null })}
      onRowClick={(row) => router.push(`${base}/${row.id}`)}
      getRowId={(row) => row.id}
      empty={
        filtered ? (
          <EmptyState
            icon={SearchX}
            title={`No ${plural} match these filters`}
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={kind === 'degree' ? GraduationCap : BookOpen}
            title={`No ${plural} yet`}
            description={`Create a ${kind}, add an intake and publish it so students can apply.`}
            action={
              <Button size="sm" onClick={() => router.push(`${base}/new`)}>
                New {kind}
              </Button>
            }
          />
        )
      }
      toolbar={
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <Tabs value={query.status ?? ALL} onValueChange={(v) => void setQuery({ status: v === ALL ? null : (v as (typeof CATALOG_STATUSES)[number]), page: null })}>
            <TabsList>
              <TabsTrigger value={ALL}>All</TabsTrigger>
              {CATALOG_STATUSES.map((s) => (
                <TabsTrigger key={s} value={s}>
                  {label(STATUS_LABELS, s)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={`Search ${plural} by title`}
            aria-label={`Search ${plural}`}
            maxLength={100}
            className="lg:max-w-sm"
          />
          {filtered && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X /> Clear filters
            </Button>
          )}
        </div>
      }
    />
  );
}
