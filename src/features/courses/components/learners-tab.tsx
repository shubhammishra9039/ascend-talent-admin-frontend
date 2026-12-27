'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { Award, Loader2, MoreHorizontal, UserPlus, Users, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { DataTable } from '@/components/data-table/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ENROLLMENT_STATUSES, type EnrollmentStatus } from '@/config/constants';
import { ENROLLMENT_SOURCE_LABELS, label, STATUS_LABELS } from '@/config/labels';
import { useStudents } from '@/features/students/hooks';
import { useDebouncedValue } from '@/hooks/use-debounce';
import { formatDate, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import { CompletionBar } from '@/features/students/components/completion-bar';
import { useCancelEnrollment, useCertificate, useEnroll, useLearners } from '../hooks';
import type { CourseDetail, Learner } from '../types';

const ALL = 'all';

export function LearnersTab({ course }: { course: CourseDetail }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [status, setStatus] = useState<EnrollmentStatus | undefined>();
  const [enrolling, setEnrolling] = useState(false);
  const [cancelling, setCancelling] = useState<Learner | null>(null);
  const list = useLearners(course.id, { page, limit, status });
  const cancel = useCancelEnrollment(course.id);
  const certificate = useCertificate();

  const openCertificate = (l: Learner) => {
    const tab = window.open('about:blank', '_blank');
    certificate.mutate(l.id, {
      onSuccess: ({ url }) => {
        if (tab) tab.location.href = url;
        else window.location.href = url;
      },
      onError: (e) => {
        tab?.close();
        toast.error(errorText(e));
      },
    });
  };

  const columns = useMemo<ColumnDef<Learner, unknown>[]>(
    () => [
      {
        id: 'student',
        header: 'Student',
        enableHiding: false,
        meta: { label: 'Student' },
        cell: ({ row }) => {
          const s = row.original.student;
          return s ? (
            <Link href={`/students/${s.id}`} className="block min-w-40 hover:underline">
              <p className="truncate font-medium">{s.name || s.studentCode}</p>
              <p className="text-muted-foreground tabular text-xs">{s.studentCode}</p>
            </Link>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      },
      {
        id: 'progress',
        header: 'Progress',
        meta: { label: 'Progress' },
        cell: ({ row }) => <CompletionBar value={row.original.progress.percent} className="w-28" />,
      },
      { id: 'status', header: 'Status', meta: { label: 'Status' }, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'source',
        header: 'Joined via',
        meta: { label: 'Joined via' },
        cell: ({ row }) => (
          <div className="text-sm">
            <p>{label(ENROLLMENT_SOURCE_LABELS, row.original.source)}</p>
            <p className="text-muted-foreground text-xs">{formatDate(row.original.startedAt)}</p>
          </div>
        ),
      },
      {
        id: 'lastActivityAt',
        header: 'Last activity',
        meta: { label: 'Last activity' },
        cell: ({ row }) => <span className="text-muted-foreground text-sm">{row.original.lastActivityAt ? formatRelative(row.original.lastActivityAt) : '—'}</span>,
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        enableHiding: false,
        cell: ({ row }) => {
          const l = row.original;
          if (!l.certificate && l.status === 'cancelled') return null;
          return (
            <div className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Actions">
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {l.certificate && (
                    <DropdownMenuItem onSelect={() => openCertificate(l)}>
                      <Award /> Certificate {l.certificate.number}
                    </DropdownMenuItem>
                  )}
                  {l.status !== 'cancelled' && (
                    <DropdownMenuItem variant="destructive" onSelect={() => setCancelling(l)}>
                      <XCircle /> Remove access
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- openCertificate only uses stable mutation functions
    [],
  );

  return (
    <>
      <Card className="py-0">
        <DataTable
          tableId="course-learners"
          columns={columns}
          data={list.data?.items}
          meta={list.data?.meta}
          isLoading={list.isLoading}
          isFetching={list.isFetching || certificate.isPending}
          error={list.error}
          onRetry={() => void list.refetch()}
          onPageChange={setPage}
          onLimitChange={(next) => {
            setLimit(next);
            setPage(1);
          }}
          getRowId={(row) => row.id}
          empty={<EmptyState icon={Users} title="No learners" description={status ? 'No learners with this status.' : 'Nobody has enrolled yet.'} />}
          toolbar={
            <div className="flex flex-wrap items-center gap-2 p-3">
              <Select
                value={status ?? ALL}
                onValueChange={(v) => {
                  setStatus(v === ALL ? undefined : (v as EnrollmentStatus));
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-[160px]" aria-label="Status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All learners</SelectItem>
                  {ENROLLMENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {label(STATUS_LABELS, s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button className="ml-auto" onClick={() => setEnrolling(true)}>
                <UserPlus /> Enrol a student
              </Button>
            </div>
          }
        />
      </Card>

      <EnrollDialog courseId={course.id} courseTitle={course.title?.en ?? ''} open={enrolling} onOpenChange={setEnrolling} />
      <ConfirmDialog
        open={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        title={`Remove ${cancelling?.student?.name ?? 'this student'} from the course?`}
        description="They lose access to the lessons. Progress is kept if they are enrolled again. Paid enrollments are not refunded automatically."
        confirmLabel="Remove access"
        destructive
        pending={cancel.isPending}
        onConfirm={() =>
          cancelling &&
          cancel.mutate(cancelling.id, {
            onSuccess: () => {
              toast.success('Access removed');
              setCancelling(null);
            },
            onError: (e) => toast.error(errorText(e)),
          })
        }
      />
    </>
  );
}

function EnrollDialog({
  courseId,
  courseTitle,
  open,
  onOpenChange,
}: {
  courseId: string;
  courseTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
  const term = useDebouncedValue(search.trim(), 300);
  const students = useStudents({ page: 1, limit: 8, search: term || undefined, sort: 'newest' });
  const enroll = useEnroll(courseId);

  const close = (next: boolean) => {
    if (enroll.isPending) return;
    onOpenChange(next);
    if (!next) {
      setSearch('');
      setSelected(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Enrol a student</DialogTitle>
          <DialogDescription>Gives free access to “{courseTitle}”. The student is notified.</DialogDescription>
        </DialogHeader>
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, phone or student code"
          aria-label="Search students"
          autoFocus
        />
        <div className="max-h-64 min-h-24 overflow-y-auto rounded-md border" role="listbox" aria-label="Students">
          {students.isLoading ? (
            <div className="flex h-24 items-center justify-center">
              <Loader2 className="text-muted-foreground size-5 animate-spin" />
            </div>
          ) : students.data?.items.length ? (
            students.data.items.map((s) => (
              <button
                key={s.id}
                type="button"
                role="option"
                aria-selected={selected?.id === s.id}
                onClick={() => setSelected({ id: s.id, name: s.name })}
                className={cn(
                  'hover:bg-muted/60 flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-sm last:border-b-0',
                  selected?.id === s.id && 'bg-primary/10',
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{s.name}</span>
                  <span className="text-muted-foreground block truncate text-xs">
                    {s.studentCode} · {s.email ?? s.phone ?? ''}
                  </span>
                </span>
                {selected?.id === s.id && <span className="text-primary text-xs font-medium">Selected</span>}
              </button>
            ))
          ) : (
            <p className="text-muted-foreground p-4 text-center text-sm">No students found.</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={enroll.isPending} onClick={() => close(false)}>
            Cancel
          </Button>
          <Button
            disabled={!selected || enroll.isPending}
            onClick={() =>
              selected &&
              enroll.mutate(selected.id, {
                onSuccess: () => {
                  toast.success(`${selected.name} enrolled`);
                  close(false);
                },
                onError: (e) => toast.error(errorText(e)),
              })
            }
          >
            {enroll.isPending && <Loader2 className="animate-spin" />}
            Enrol {selected ? selected.name : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
