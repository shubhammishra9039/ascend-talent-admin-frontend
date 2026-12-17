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
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PAGE_SIZES, PAYMENT_CHANNELS, PAYMENT_PURPOSES, PAYMENT_STATUSES } from '@/config/constants';
import { label, PAYMENT_CHANNEL_LABELS, PAYMENT_PURPOSE_LABELS, STATUS_LABELS } from '@/config/labels';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { formatINR } from '@/lib/format';
import { paymentColumns } from '../columns';
import { useExportPayments, usePayments, useReconcile } from '../hooks';

const ALL = 'all';
const dayStart = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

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

  const filters = {
    search: query.search || undefined,
    status: query.status ?? undefined,
    channel: query.channel ?? undefined,
    purpose: query.purpose ?? undefined,
    from: dayStart(query.from),
    to: dayEnd(query.to),
  };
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

  const clearFilters = () => {
    setSearchInput('');
    void setQuery({ search: null, status: null, channel: null, purpose: null, from: null, to: null, page: null });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={filtered ? 'Collected (filtered)' : 'Collected'}
          value={formatINR(totals?.collected ?? 0)}
          icon={Wallet}
          tone="success"
          loading={list.isLoading}
        />
        <StatCard label={filtered ? 'Refunded (filtered)' : 'Refunded'} value={formatINR(totals?.refunded ?? 0)} icon={Undo2} tone="danger" loading={list.isLoading} />
        <StatCard
          label="Net"
          value={formatINR((totals?.collected ?? 0) - (totals?.refunded ?? 0))}
          icon={Banknote}
          loading={list.isLoading}
        />
        <StatCard
          label="Offline proofs to verify"
          value={waiting}
          icon={FileCheck2}
          tone="warning"
          href="/payments?channel=offline&status=pending"
          loading={offlineQueue.isLoading}
        />
      </div>

      <DataTable
        tableId="payments"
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
            <EmptyState icon={Wallet} title="No payments yet" description="Payments appear here once students pay a fee." />
          )
        }
        toolbar={
          <div className="space-y-2">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
              <Input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Payment no. (PAY-…), student name, code, phone or email"
                aria-label="Search payments"
                maxLength={100}
                className="lg:max-w-md"
              />
              <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                <Button
                  variant={showingQueue ? 'secondary' : 'outline'}
                  onClick={() =>
                    void setQuery(
                      showingQueue ? { channel: null, status: null, page: null } : { channel: 'offline', status: 'pending', page: null },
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
                        onSuccess: (r) => toast.success(`Checked ${r.checked} payment(s): ${r.settled} settled, ${r.closed} closed`),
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
                value={query.status ?? ALL}
                onValueChange={(v) => void setQuery({ status: v === ALL ? null : (v as (typeof PAYMENT_STATUSES)[number]), page: null })}
              >
                <SelectTrigger className="w-[170px]" aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  {PAYMENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {label(STATUS_LABELS, s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={query.channel ?? ALL}
                onValueChange={(v) => void setQuery({ channel: v === ALL ? null : (v as (typeof PAYMENT_CHANNELS)[number]), page: null })}
              >
                <SelectTrigger className="w-[160px]" aria-label="Channel">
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
                onValueChange={(v) => void setQuery({ purpose: v === ALL ? null : (v as (typeof PAYMENT_PURPOSES)[number]), page: null })}
              >
                <SelectTrigger className="w-[170px]" aria-label="Purpose">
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
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground text-sm">Created</span>
                <Input
                  type="date"
                  value={query.from}
                  max={query.to || undefined}
                  onChange={(e) => void setQuery({ from: e.target.value || null, page: null })}
                  aria-label="Created from"
                  className="w-[150px]"
                />
                <span className="text-muted-foreground text-sm">to</span>
                <Input
                  type="date"
                  value={query.to}
                  min={query.from || undefined}
                  onChange={(e) => void setQuery({ to: e.target.value || null, page: null })}
                  aria-label="Created to"
                  className="w-[150px]"
                />
              </div>
              {filtered && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X /> Clear filters
                </Button>
              )}
            </div>
          </div>
        }
      />
    </div>
  );
}
