'use client';

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type VisibilityState,
} from '@tanstack/react-table';
import { useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ErrorState } from '@/components/feedback/error-state';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/ui-store';
import type { PaginationMeta } from '@/types/api';
import { DataTablePagination } from './data-table-pagination';

export interface DataTableProps<TData> {
  /** Used to remember hidden columns per table. */
  tableId: string;
  columns: ColumnDef<TData, unknown>[];
  data: TData[] | undefined;
  meta: PaginationMeta | undefined;
  isLoading: boolean;
  isFetching?: boolean;
  error?: unknown;
  onRetry?: () => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  empty: React.ReactNode;
  onRowClick?: (row: TData) => void;
  getRowId?: (row: TData) => string;
  toolbar?: React.ReactNode;
  /** `card` puts the toolbar, table and pagination inside one card. */
  variant?: 'plain' | 'card';
}

/**
 * Server-side table: the API pages, sorts and filters; this component only renders.
 * Filters live in the URL (nuqs) in the page that owns the table.
 */
export function DataTable<TData>({
  tableId,
  columns,
  data,
  meta,
  isLoading,
  isFetching,
  error,
  onRetry,
  onPageChange,
  onLimitChange,
  empty,
  onRowClick,
  getRowId,
  toolbar,
  variant = 'plain',
}: DataTableProps<TData>) {
  const hidden = useUiStore((s) => s.hiddenColumns[tableId]);
  const setHidden = useUiStore((s) => s.setHiddenColumns);
  const density = useUiStore((s) => s.tableDensity);

  const columnVisibility = useMemo<VisibilityState>(
    () => Object.fromEntries((hidden ?? []).map((id) => [id, false])),
    [hidden],
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table v8 is not compiler-compatible yet
  const table = useReactTable({
    data: data ?? [],
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount: meta?.totalPages ?? -1,
    state: { columnVisibility },
    onColumnVisibilityChange: (updater) => {
      const next = typeof updater === 'function' ? updater(columnVisibility) : updater;
      setHidden(
        tableId,
        Object.entries(next)
          .filter(([, visible]) => !visible)
          .map(([id]) => id),
      );
    },
  });

  const rows = table.getRowModel().rows;
  const cellPadding = density === 'compact' ? 'py-1.5' : 'py-3';
  const isCard = variant === 'card';
  const visibleColumns = table.getVisibleLeafColumns().length;

  return (
    <div className={isCard ? 'bg-card overflow-hidden rounded-xl border shadow-sm' : 'space-y-3'}>
      {toolbar}
      <div className={cn(
          'bg-card relative overflow-hidden',
          !isCard && 'rounded-lg border',
          isFetching && !isLoading && 'opacity-80',
        )}>
        {isFetching && !isLoading && (
          <div className="bg-primary/70 absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse" aria-hidden />
        )}
        <Table className={cn(isCard && '[&_:is(td,th):first-child]:pl-5 [&_:is(td,th):last-child]:pr-5')}>
          <TableHeader className="bg-muted/60 sticky top-0">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead key={header.id} className="text-muted-foreground h-10 text-xs font-medium whitespace-nowrap">
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }, (_, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  {Array.from({ length: visibleColumns }, (_, j) => (
                    <TableCell key={j} className={cellPadding}>
                      <Skeleton className="h-4 w-full max-w-40" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : error ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={visibleColumns}>
                  <ErrorState error={error} onRetry={onRetry} />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={visibleColumns}>{empty}</TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={cn(onRowClick && 'cursor-pointer')}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className={cellPadding}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {meta && meta.total > 0 && (
        <div className={cn(isCard && 'border-t px-5 py-3')}>
          <DataTablePagination meta={meta} onPageChange={onPageChange} onLimitChange={onLimitChange} table={table} />
        </div>
      )}
    </div>
  );
}
