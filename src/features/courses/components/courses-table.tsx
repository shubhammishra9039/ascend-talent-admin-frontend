'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { MonitorPlay, SearchX, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useState } from 'react';
import { StatusBadge } from '@/components/common/status-badge';
import { DataTable } from '@/components/data-table/data-table';
import { FilterTabs } from '@/components/data-table/filter-tabs';
import { SearchInput } from '@/components/data-table/search-input';
import { TitleCell } from '@/components/data-table/title-cell';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { COURSE_STATUSES, PAGE_SIZES } from '@/config/constants';
import { COURSE_LEVEL_LABELS, label, STATUS_LABELS } from '@/config/labels';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { formatINR, formatRelative } from '@/lib/format';
import { formatDuration } from '../form';
import { useCourseCounts, useCourses } from '../hooks';
import type { CourseListItem } from '../types';

const STATUS_TABS = [undefined, ...COURSE_STATUSES];

const columns: ColumnDef<CourseListItem, unknown>[] = [
  {
    id: 'title',
    header: 'Course',
    enableHiding: false,
    meta: { label: 'Course' },
    cell: ({ row }) => (
      <TitleCell
        icon={MonitorPlay}
        href={`/courses/${row.original.id}`}
        title={row.original.title?.en ?? row.original.slug}
        subtitle={[row.original.category, label(COURSE_LEVEL_LABELS, row.original.level), row.original.instructor].filter(Boolean).join(' · ')}
        featured={row.original.isFeatured}
      />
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
    header: () => <div className="pr-6 text-right">Price</div>,
    meta: { label: 'Price' },
    cell: ({ row }) => <div className="tabular pr-6 text-right font-medium">{row.original.isFree ? 'Free' : formatINR(row.original.price)}</div>,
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
  const counts = useCourseCounts(STATUS_TABS, { search: query.search || undefined });
  const filtered = Boolean(query.search || query.status);
  const clear = () => {
    setSearchInput('');
    void setQuery({ search: null, status: null, page: null });
  };

  return (
    <DataTable
      tableId="courses"
      variant="card"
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
        <>
          <FilterTabs
            label="Status"
            value={query.status}
            onChange={(status) => void setQuery({ status, page: null })}
            tabs={[
              { value: null, label: 'All', count: counts[0] },
              ...COURSE_STATUSES.map((s, i) => ({ value: s, label: label(STATUS_LABELS, s), count: counts[i + 1] })),
            ]}
          />
          <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center">
            <SearchInput value={searchInput} onChange={setSearchInput} placeholder="Search by title, slug or category" label="Search courses" />
            {filtered && (
              <Button variant="ghost" size="sm" onClick={clear}>
                <X /> Clear filters
              </Button>
            )}
          </div>
        </>
      }
    />
  );
}
