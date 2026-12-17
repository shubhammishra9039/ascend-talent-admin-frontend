'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { MonitorPlay, SearchX, Star, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useState } from 'react';
import { StatusBadge } from '@/components/common/status-badge';
import { DataTable } from '@/components/data-table/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { COURSE_STATUSES, PAGE_SIZES } from '@/config/constants';
import { COURSE_LEVEL_LABELS, label, STATUS_LABELS } from '@/config/labels';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { formatINR, formatRelative } from '@/lib/format';
import { formatDuration } from '../form';
import { useCourses } from '../hooks';
import type { CourseListItem } from '../types';

const ALL = 'all';

const columns: ColumnDef<CourseListItem, unknown>[] = [
  {
    id: 'title',
    header: 'Course',
    enableHiding: false,
    meta: { label: 'Course' },
    cell: ({ row }) => (
      <div className="min-w-56">
        <p className="flex items-center gap-1.5 font-medium">
          {row.original.title?.en ?? row.original.slug}
          {row.original.isFeatured && <Star className="size-3.5 fill-amber-400 text-amber-400" aria-label="Featured" />}
        </p>
        <p className="text-muted-foreground truncate text-xs">
          {[row.original.category, label(COURSE_LEVEL_LABELS, row.original.level), row.original.instructor].filter(Boolean).join(' · ')}
        </p>
      </div>
    ),
  },
  { id: 'status', header: 'Status', meta: { label: 'Status' }, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  {
    id: 'lessons',
    header: 'Lessons',
    meta: { label: 'Lessons' },
    cell: ({ row }) => (
      <div className="text-sm">
        <p className="tabular">{row.original.totalLessons} published</p>
        <p className="text-muted-foreground text-xs">{formatDuration(row.original.totalDurationSec)}</p>
      </div>
    ),
  },
  {
    id: 'price',
    header: () => <div className="text-right">Price</div>,
    meta: { label: 'Price' },
    cell: ({ row }) => <div className="tabular text-right">{row.original.isFree ? 'Free' : formatINR(row.original.price)}</div>,
  },
  {
    id: 'updatedAt',
    header: 'Updated',
    meta: { label: 'Updated' },
    cell: ({ row }) => <span className="text-muted-foreground text-sm">{formatRelative(row.original.updatedAt)}</span>,
  },
];

export function CoursesTable() {
  const router = useRouter();
  const [query, setQuery] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(20),
      search: parseAsString.withDefault(''),
      status: parseAsStringLiteral(COURSE_STATUSES),
    },
    { history: 'replace' },
  );
  const [searchInput, setSearchInput] = useState(query.search);
  const debounced = useDebouncedValue(searchInput.trim(), 400);
  useEffect(() => {
    if (debounced !== query.search) void setQuery({ search: debounced || null, page: null });
  }, [debounced, query.search, setQuery]);

  const limit = (PAGE_SIZES as readonly number[]).includes(query.limit) ? query.limit : 20;
  const list = useCourses({ page: Math.max(1, query.page), limit, search: query.search || undefined, status: query.status ?? undefined });
  const filtered = Boolean(query.search || query.status);
  const clear = () => {
    setSearchInput('');
    void setQuery({ search: null, status: null, page: null });
  };

  return (
    <DataTable
      tableId="courses"
      columns={columns}
      data={list.data?.items}
      meta={list.data?.meta}
      isLoading={list.isLoading}
      isFetching={list.isFetching}
      error={list.error}
      onRetry={() => void list.refetch()}
      onPageChange={(page) => void setQuery({ page })}
      onLimitChange={(next) => void setQuery({ limit: next, page: null })}
      onRowClick={(row) => router.push(`/courses/${row.id}`)}
      getRowId={(row) => row.id}
      empty={
        filtered ? (
          <EmptyState
            icon={SearchX}
            title="No courses match these filters"
            action={
              <Button variant="outline" size="sm" onClick={clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={MonitorPlay}
            title="No courses yet"
            description="Create a course, add sections and lessons, then publish it."
            action={
              <Button size="sm" onClick={() => router.push('/courses/new')}>
                New course
              </Button>
            }
          />
        )
      }
      toolbar={
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <Tabs value={query.status ?? ALL} onValueChange={(v) => void setQuery({ status: v === ALL ? null : (v as (typeof COURSE_STATUSES)[number]), page: null })}>
            <TabsList>
              <TabsTrigger value={ALL}>All</TabsTrigger>
              {COURSE_STATUSES.map((s) => (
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
            placeholder="Search by title, slug or category"
            aria-label="Search courses"
            maxLength={100}
            className="lg:max-w-sm"
          />
          {filtered && (
            <Button variant="ghost" size="sm" onClick={clear}>
              <X /> Clear filters
            </Button>
          )}
        </div>
      }
    />
  );
}
