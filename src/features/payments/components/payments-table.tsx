'use client';

import { Banknote, Download, FileCheck2, Loader2, RefreshCcw, SearchX, Undo2, Wallet, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { Can } from '@/components/common/can';
import { StatCard } from '@/components/common/stat-card';
import { DataTable } from '@/components/data-table/data-table';
import { FilterTabs } from '@/components/data-table/filter-tabs';
import { SearchInput } from '@/components/data-table/search-input';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PAGE_SIZES, PAYMENT_CHANNELS, PAYMENT_PURPOSES, PAYMENT_STATUSES } from '@/config/constants';
import { label, PAYMENT_CHANNEL_LABELS, PAYMENT_PURPOSE_LABELS, STATUS_LABELS } from '@/config/labels';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { formatINR, formatNumber } from '@/lib/format';
import { paymentColumns } from '../columns';
import { useExportPayments, usePaymentCounts, usePayments, useReconcile } from '../hooks';

const ALL = 'all';
const STATUS_TABS = [undefined, ...PAYMENT_STATUSES];
const dayStart = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

/** Card totals: ".00" is dropped so crore-sized amounts still fit. */
const formatTotal = (paise: number) => formatINR(paise).replace(/\.00$/, '');

export function PaymentsTable() {
  const router = useRouter();
  const [query, setQuery] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      limit: parseAsInteger.withDefault(20),
      search: parseAsString.withDefault(''),
      status: parseAsStringLiteral(PAYMENT_STATUSES),
      channel: parseAsStringLiteral(PAYMENT_CHANNELS),
      purpose: parseAsStringLiteral(PAYMENT_PURPOSES),
      from: parseAsString.withDefault(''),
      to: parseAsString.withDefault(''),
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
    channel: query.channel ?? undefined,
    purpose: query.purpose ?? undefined,
    from: dayStart(query.from),
    to: dayEnd(query.to),
  };
  const filters = { ...tabFilters, status: query.status ?? undefined };
  const counts = usePaymentCounts(STATUS_TABS, tabFilters);
  const limit = (PAGE_SIZES as readonly number[]).includes(query.limit) ? query.limit : 20;
  const list = usePayments({ ...filters, page: Math.max(1, query.page), limit });
  const offlineQueue = usePayments({ page: 1, limit: 1, channel: 'offline', status: 'pending' });
  const exporter = useExportPayments();
  const reconcile = useReconcile();
  const columns = useMemo(() => paymentColumns(), []);
  const filtered = Boolean(query.search || query.status || query.channel || query.purpose || query.from || query.to);
  const showingQueue = query.channel === 'offline' && query.status === 'pending';
  const totals = list.data?.meta.totals;
  const waiting = offlineQueue.data?.meta.total ?? 0;

  const totalsHint = filtered ? 'Matching your filters' : 'All time';

  const clearFilters = () => {
    setSearchInput('');
    void setQuery({ search: null, status: null, channel: null, purpose: null, from: null, to: null, page: null });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Collected"
          value={formatTotal(totals?.collected ?? 0)}
          icon={Wallet}
          tone="success"
          hint={totalsHint}
          loading={list.isLoading}
          error={list.isError}
        />
        <StatCard
          label="Refunded"
          value={formatTotal(totals?.refunded ?? 0)}
          icon={Undo2}
          tone={totals?.refunded ? 'danger' : 'neutral'}
          hint={totalsHint}
          loading={list.isLoading}
          error={list.isError}
        />
        <StatCard
          label="Net received"
          value={formatTotal((totals?.collected ?? 0) - (totals?.refunded ?? 0))}
          icon={Banknote}
          hint="Collected minus refunded"
          loading={list.isLoading}
          error={list.isError}
        />
        <StatCard
          label="Offline proofs"
          value={formatNumber(waiting)}
          icon={FileCheck2}
          tone={waiting ? 'warning' : 'neutral'}
          hint={waiting ? 'Payments to verify' : 'All caught up'}
          href="/payments?channel=offline&status=pending"
          loading={offlineQueue.isLoading}
          error={offlineQueue.isError}
        />
      </div>

      <DataTable
        tableId="payments"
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
        onRowClick={(row) => router.push(`/payments/${row.id}`)}
        getRowId={(row) => row.id}
        empty={
          showingQueue ? (
            <EmptyState icon={FileCheck2} title="No offline proofs waiting" description="All caught up." />
          ) : filtered ? (
            <EmptyState
              icon={SearchX}
              title="No payments match these filters"
              action={
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Wallet}
              title="No payments yet"
              description="Payments appear here once students pay a fee."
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
                ...PAYMENT_STATUSES.map((s, i) => ({ value: s, label: label(STATUS_LABELS, s), count: counts[i + 1] })),
              ]}
            />
            <div className="space-y-3 border-b px-5 py-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <SearchInput
                  value={searchInput}
                  onChange={setSearchInput}
                  placeholder="Search by payment no., student, phone or email"
                  label="Search payments"
                />
                <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                  <Button
                    variant={showingQueue ? 'secondary' : 'outline'}
                    onClick={() =>
                      void setQuery(
                        showingQueue
                          ? { channel: null, status: null, page: null }
                          : { channel: 'offline', status: 'pending', page: null },
                      )
                    }
                  >
                    <FileCheck2 /> Offline proofs{waiting > 0 ? ` (${waiting})` : ''}
                  </Button>
                  <Can permission="payment:manage">
                    <Button
                      variant="outline"
                      disabled={reconcile.isPending}
                      title="Checks unfinished gateway payments older than 30 minutes and closes expired ones"
                      onClick={() =>
                        reconcile.mutate(undefined, {
                          onSuccess: (r) =>
                            toast.success(`Checked ${r.checked} payment(s): ${r.settled} settled, ${r.closed} closed`),
                          onError: (e) => toast.error(errorText(e)),
                        })
                      }
                    >
                      {reconcile.isPending ? <Loader2 className="animate-spin" /> : <RefreshCcw />} Reconcile
                    </Button>
                  </Can>
                  <Button
                    variant="outline"
                    disabled={exporter.isPending}
                    onClick={() =>
                      exporter.mutate(filters, {
                        onSuccess: () => toast.success('Export downloaded (up to 5,000 rows)'),
                        onError: (e) => toast.error(errorText(e) || 'Export failed'),
                      })
                    }
                  >
                    {exporter.isPending ? <Loader2 className="animate-spin" /> : <Download />} Export CSV
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={query.channel ?? ALL}
                  onValueChange={(v) =>
                    void setQuery({ channel: v === ALL ? null : (v as (typeof PAYMENT_CHANNELS)[number]), page: null })
                  }
                >
                  <SelectTrigger className="flex-1 sm:w-[160px] sm:flex-none" aria-label="Channel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All channels</SelectItem>
                    {PAYMENT_CHANNELS.map((c) => (
                      <SelectItem key={c} value={c}>
                        {label(PAYMENT_CHANNEL_LABELS, c)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={query.purpose ?? ALL}
                  onValueChange={(v) =>
                    void setQuery({ purpose: v === ALL ? null : (v as (typeof PAYMENT_PURPOSES)[number]), page: null })
                  }
                >
                  <SelectTrigger className="flex-1 sm:w-[170px] sm:flex-none" aria-label="Purpose">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All purposes</SelectItem>
                    {PAYMENT_PURPOSES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {label(PAYMENT_PURPOSE_LABELS, p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                  <span className="text-muted-foreground text-sm max-sm:sr-only">Created</span>
                  <Input
                    type="date"
                    value={query.from}
                    max={query.to || undefined}
                    onChange={(e) => void setQuery({ from: e.target.value || null, page: null })}
                    aria-label="Created from"
                    className="min-w-0 flex-1 sm:w-[150px] sm:flex-none"
                  />
                  <span className="text-muted-foreground text-sm">to</span>
                  <Input
                    type="date"
                    value={query.to}
                    min={query.from || undefined}
                    onChange={(e) => void setQuery({ to: e.target.value || null, page: null })}
                    aria-label="Created to"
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
    </div>
  );
}
