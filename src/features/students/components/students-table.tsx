'use client';

import { SearchX, Users, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useState } from 'react';
import { DataTable } from '@/components/data-table/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PAGE_SIZES, STUDENT_SORTS, VERIFICATION_STATUSES } from '@/config/constants';
import { label, STATUS_LABELS, STUDENT_SORT_LABELS } from '@/config/labels';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { studentColumns } from '../columns';
import { useStudents } from '../hooks';

const ALL = 'all';
const ACCOUNT = ['active', 'blocked'] as const;

/** Filters, sort and paging are kept in the URL, so a filtered list can be bookmarked or shared. */
export function StudentsTable() {
  const router = useRouter();

  const [query, setQuery] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(20),
      search: parseAsString.withDefault(''),
      verification: parseAsStringLiteral(VERIFICATION_STATUSES),
      account: parseAsStringLiteral(ACCOUNT),
      sort: parseAsStringLiteral(STUDENT_SORTS).withDefault('newest'),
    },
    { history: 'replace' },
  );

  const [searchInput, setSearchInput] = useState(query.search);
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 400);
  useEffect(() => {
    if (debouncedSearch !== query.search) void setQuery({ search: debouncedSearch || null, page: null });
  }, [debouncedSearch, query.search, setQuery]);

  const limit = (PAGE_SIZES as readonly number[]).includes(query.limit) ? query.limit : 20;
  const params = {
    page: Math.max(1, query.page),
    limit,
    search: query.search || undefined,
    verificationStatus: query.verification ?? undefined,
    accountStatus: query.account ?? undefined,
    sort: query.sort,
  };
  const students = useStudents(params);
  const filtered = Boolean(query.search || query.verification || query.account);

  const clearFilters = () => {
    setSearchInput('');
    void setQuery({ search: null, verification: null, account: null, page: null });
  };

  return (
    <DataTable
      tableId="students"
      columns={studentColumns}
      data={students.data?.items}
      meta={students.data?.meta}
      isLoading={students.isLoading}
      isFetching={students.isFetching}
      error={students.error}
      onRetry={() => void students.refetch()}
      onPageChange={(page) => void setQuery({ page })}
      onLimitChange={(next) => void setQuery({ limit: next, page: null })}
      onRowClick={(row) => router.push(`/students/${row.id}`)}
      getRowId={(row) => row.id}
      empty={
        filtered ? (
          <EmptyState
            icon={SearchX}
            title="No students match these filters"
            description="Try a different search or clear the filters."
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState icon={Users} title="No students yet" description="Students appear here once they register in the mobile app." />
        )
      }
      toolbar={
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, email, phone or student code"
            aria-label="Search students"
            maxLength={100}
            className="lg:max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={query.verification ?? ALL}
              onValueChange={(v) =>
                void setQuery({ verification: v === ALL ? null : (v as (typeof VERIFICATION_STATUSES)[number]), page: null })
              }
            >
              <SelectTrigger className="w-[170px]" aria-label="Verification status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All verification</SelectItem>
                {VERIFICATION_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {label(STATUS_LABELS, s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={query.account ?? ALL}
              onValueChange={(v) => void setQuery({ account: v === ALL ? null : (v as (typeof ACCOUNT)[number]), page: null })}
            >
              <SelectTrigger className="w-[150px]" aria-label="Account status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All accounts</SelectItem>
                {ACCOUNT.map((s) => (
                  <SelectItem key={s} value={s}>
                    {label(STATUS_LABELS, s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={query.sort} onValueChange={(v) => void setQuery({ sort: v as (typeof STUDENT_SORTS)[number], page: null })}>
              <SelectTrigger className="w-[170px]" aria-label="Sort by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STUDENT_SORTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {STUDENT_SORT_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {filtered && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X /> Clear filters
              </Button>
            )}
          </div>
        </div>
      }
    />
  );
}
