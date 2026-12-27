'use client';

import { Download, FileStack, Loader2, SearchX, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { DataTable } from '@/components/data-table/data-table';
import { FilterTabs } from '@/components/data-table/filter-tabs';
import { SearchInput } from '@/components/data-table/search-input';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ADMISSION_SORTS, ADMISSION_STATUSES, CATALOG_KINDS, PAGE_SIZES } from '@/config/constants';
import { ADMISSION_SORT_LABELS, label, STATUS_LABELS } from '@/config/labels';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { admissionColumns } from '../columns';
import { useAdmissionCounts, useAdmissions, useExportAdmissions } from '../hooks';

const ALL = 'all';
const ASSIGNED = ['me', 'unassigned'] as const;
const STATUSES = ADMISSION_STATUSES.filter((s) => s !== 'draft');
const STATUS_TABS = [undefined, ...STATUSES];
/** Statuses where the next step is ours, not the student's. */
const QUEUES: readonly string[] = ['submitted', 'under_review'];

/** "yyyy-mm-dd" from a date input → ISO bounds of that local day. */
const dayStart = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

export function AdmissionsTable() {
  const router = useRouter();
  const [query, setQuery] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(20),
      search: parseAsString.withDefault(''),
      status: parseAsStringLiteral(STATUSES),
      type: parseAsStringLiteral(CATALOG_KINDS),
      assigned: parseAsStringLiteral(ASSIGNED),
      from: parseAsString.withDefault(''),
      to: parseAsString.withDefault(''),
      sort: parseAsStringLiteral(ADMISSION_SORTS).withDefault('newest'),
    },
    { history: 'replace' },
  );

  const [searchInput, setSearchInput] = useState(query.search);
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 400);
  useEffect(() => {
    if (debouncedSearch !== query.search) void setQuery({ search: debouncedSearch || null, page: null });
  }, [debouncedSearch, query.search, setQuery]);

  const tabFilters = {
    search: query.search || undefined,
    targetType: query.type ?? undefined,
    assignedTo: query.assigned ?? undefined,
    from: dayStart(query.from),
    to: dayEnd(query.to),
  };
  const filters = { ...tabFilters, status: query.status ?? undefined };
  const counts = useAdmissionCounts(STATUS_TABS, tabFilters);
  const limit = (PAGE_SIZES as readonly number[]).includes(query.limit) ? query.limit : 20;
  const list = useAdmissions({ ...filters, page: Math.max(1, query.page), limit, sort: query.sort });
  const exporter = useExportAdmissions();
  const columns = useMemo(() => admissionColumns(), []);
  const filtered = Boolean(query.search || query.status || query.type || query.assigned || query.from || query.to);
  const badRange = Boolean(query.from && query.to && query.from > query.to);

  const clearFilters = () => {
    setSearchInput('');
    void setQuery({ search: null, status: null, type: null, assigned: null, from: null, to: null, page: null });
  };

  const exportCsv = () =>
    exporter.mutate(filters, {
      onSuccess: () => toast.success('Export downloaded (up to 5,000 rows)'),
      onError: (e) => toast.error(errorText(e) || 'Export failed'),
    });

  return (
    <DataTable
      tableId="admissions"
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
      onRowClick={(row) => router.push(`/admissions/${row.id}`)}
      getRowId={(row) => row.id}
      empty={
        filtered ? (
          <EmptyState
            icon={SearchX}
            title="No applications match these filters"
            description={
              badRange ? 'The "from" date is after the "to" date.' : 'Try a different search or clear the filters.'
            }
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={FileStack}
            title="No applications yet"
            description="Applications appear here once students submit them in the app."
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
              ...STATUSES.map((s, i) => ({
                value: s,
                label: label(STATUS_LABELS, s),
                count: counts[i + 1],
                queue: QUEUES.includes(s),
              })),
            ]}
          />
          <div className="space-y-3 border-b px-5 py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                placeholder="Search by application no., student, phone or email"
                label="Search applications"
              />
              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                <Select
                  value={query.sort}
                  onValueChange={(v) => void setQuery({ sort: v as (typeof ADMISSION_SORTS)[number], page: null })}
                >
                  <SelectTrigger className="flex-1 sm:w-[170px] sm:flex-none" aria-label="Sort by">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ADMISSION_SORTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {ADMISSION_SORT_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={exportCsv} disabled={exporter.isPending}>
                  {exporter.isPending ? <Loader2 className="animate-spin" /> : <Download />} Export CSV
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={query.type ?? ALL}
                onValueChange={(v) =>
                  void setQuery({ type: v === ALL ? null : (v as (typeof CATALOG_KINDS)[number]), page: null })
                }
              >
                <SelectTrigger className="flex-1 sm:w-[150px] sm:flex-none" aria-label="Type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All types</SelectItem>
                  <SelectItem value="degree">Degrees</SelectItem>
                  <SelectItem value="program">Programs</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={query.assigned ?? ALL}
                onValueChange={(v) =>
                  void setQuery({ assigned: v === ALL ? null : (v as (typeof ASSIGNED)[number]), page: null })
                }
              >
                <SelectTrigger className="flex-1 sm:w-[160px] sm:flex-none" aria-label="Reviewer">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Any reviewer</SelectItem>
                  <SelectItem value="me">Assigned to me</SelectItem>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex w-full items-center gap-1.5 sm:w-auto">
                <span className="text-muted-foreground text-sm max-sm:sr-only">Submitted</span>
                <Input
                  type="date"
                  value={query.from}
                  max={query.to || undefined}
                  onChange={(e) => void setQuery({ from: e.target.value || null, page: null })}
                  aria-label="Submitted from"
                  className="min-w-0 flex-1 sm:w-[150px] sm:flex-none"
                />
                <span className="text-muted-foreground text-sm">to</span>
                <Input
                  type="date"
                  value={query.to}
                  min={query.from || undefined}
                  onChange={(e) => void setQuery({ to: e.target.value || null, page: null })}
                  aria-label="Submitted to"
                  className="min-w-0 flex-1 sm:w-[150px] sm:flex-none"
                />
              </div>
              {filtered && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X /> Clear filters
                </Button>
              )}
            </div>
          </div>
        </>
      }
    />
  );
}
