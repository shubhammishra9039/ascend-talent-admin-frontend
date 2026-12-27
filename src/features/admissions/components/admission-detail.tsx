'use client';

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileQuestion,
  GraduationCap,
  Loader2,
  UserCheck,
  UserMinus,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';
import { Can } from '@/components/common/can';
import { ReasonDialog } from '@/components/common/reason-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { ErrorState } from '@/components/feedback/error-state';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AdmissionStatus, DocumentType } from '@/config/constants';
import { ACTOR_LABELS, DOCUMENT_TYPE_LABELS, label } from '@/config/labels';
import { AdmissionPaymentsCard } from '@/features/payments/components/admission-payments-card';
import { ActivityTab } from '@/features/students/components/activity-tab';
import { DocumentsTab } from '@/features/students/components/documents-tab';
import { StudentContactCard } from '@/features/students/components/student-contact-card';
import { ApiError } from '@/lib/api/errors';
import { formatDate, formatDateTime, formatINR, humanize } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';
import { useAdmission, useAdmissionAction, type AdmissionAction } from '../hooks';
import type { AdmissionDetail } from '../types';
import { AdmissionProgress } from './admission-progress';
import { RequestDocumentsDialog } from './request-documents-dialog';

/** Underlined tabs in the brand colour, sitting on the row's bottom border. */
const TAB_CLASS =
  'px-0 data-[state=active]:text-primary dark:data-[state=active]:text-primary after:bg-primary group-data-[orientation=horizontal]/tabs:after:bottom-0';

const TABS = ['documents', 'application', 'timeline', 'activity'] as const;
type Dialog = 'request' | 'approve' | 'reject' | 'enroll' | null;

const REVIEWABLE: AdmissionStatus[] = ['submitted', 'under_review'];
const ASSIGNABLE: AdmissionStatus[] = ['submitted', 'under_review', 'documents_required'];

export function AdmissionDetailView({ id }: { id: string }) {
  const query = useAdmission(id);
  const action = useAdmissionAction(id);
  const me = useAuthStore((s) => s.user);
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('documents'));
  const [dialog, setDialog] = useState<Dialog>(null);

  if (query.isLoading) return <DetailSkeleton />;
  if (query.isError || !query.data) {
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    );
  }

  const a = query.data;
  const run = (input: AdmissionAction, success: string) =>
    action.mutate(input, {
      onSuccess: () => {
        toast.success(success);
        setDialog(null);
      },
      onError: (e) =>
        toast.error(
          e instanceof ApiError && e.code === 'INVALID_STATUS_TRANSITION'
            ? `${e.message}. The page has been refreshed.`
            : e.message,
        ),
    });

  const canReview = REVIEWABLE.includes(a.status);
  const canReject = canReview || a.status === 'documents_required';
  const canAssign = ASSIGNABLE.includes(a.status);
  const assignedToMe = Boolean(me && a.assignedTo?.id === me.id);
  const pendingDocs = a.documents.filter((d) => d.status === 'pending').length;
  const rejectedTypes = [
    ...new Set(a.documents.filter((d) => d.status === 'rejected').map((d) => d.type)),
  ] as DocumentType[];
  const targetHref = `/${a.targetType === 'degree' ? 'degrees' : 'programs'}/${a.targetId}`;
  const busy = action.isPending;

  return (
    <>
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link href="/admissions">
          <ArrowLeft /> All applications
        </Link>
      </Button>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="tabular text-2xl font-semibold tracking-tight">{a.applicationNo}</h1>
              <StatusBadge status={a.status} />
            </div>
            <p className="text-sm">
              <Link href={targetHref} className="font-medium hover:underline">
                {a.targetTitle.en}
              </Link>
              <span className="text-muted-foreground">
                {' · '}
                {[a.targetType === 'degree' ? 'Degree' : 'Program', a.specialization, a.intake && `Intake ${a.intake}`]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </p>
          </div>

          <Can permission="admission:manage">
            <div className="flex flex-wrap gap-2 lg:justify-end">
              {canAssign &&
                me &&
                (assignedToMe ? (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => run({ type: 'assign', adminId: null }, 'You are no longer the reviewer')}
                  >
                    <UserMinus /> Unassign me
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      run(
                        { type: 'assign', adminId: me.id },
                        a.status === 'submitted' ? 'Assigned to you — review started' : 'Assigned to you',
                      )
                    }
                  >
                    <UserCheck /> {a.assignedTo ? 'Take over review' : 'Assign to me'}
                  </Button>
                ))}
              {canReview && (
                <Button variant="outline" disabled={busy} onClick={() => setDialog('request')}>
                  <FileQuestion /> Request documents
                </Button>
              )}
              {canReject && (
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  disabled={busy}
                  onClick={() => setDialog('reject')}
                >
                  <XCircle /> Reject
                </Button>
              )}
              {canReview && (
                <Button disabled={busy} onClick={() => setDialog('approve')}>
                  <CheckCircle2 /> Approve
                </Button>
              )}
              {a.status === 'approved' && (
                <Button disabled={busy} onClick={() => setDialog('enroll')}>
                  <GraduationCap /> Mark enrolled
                </Button>
              )}
              {busy && <Loader2 className="text-muted-foreground size-5 animate-spin self-center" />}
            </div>
          </Can>
        </CardContent>
        <AdmissionProgress status={a.status} />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t p-5 sm:px-6 lg:grid-cols-4">
          <Summary label="Submitted">{a.submittedAt ? formatDateTime(a.submittedAt) : 'Not submitted yet'}</Summary>
          <Summary label="Decided">{a.decidedAt ? formatDateTime(a.decidedAt) : 'No decision yet'}</Summary>
          <Summary label="Payment">
            <StatusBadge status={a.paymentStatus} />
          </Summary>
          <Summary label="Reviewer">
            {a.assignedTo ? (
              <>
                {a.assignedTo.name}
                {assignedToMe && <span className="text-muted-foreground font-normal"> (you)</span>}
              </>
            ) : (
              <span className="text-muted-foreground font-normal">Unassigned</span>
            )}
          </Summary>
        </dl>
      </Card>

      {a.status === 'documents_required' && a.requestedDocuments.length > 0 && (
        <Alert>
          <AlertTriangle />
          <AlertTitle>Waiting for the student</AlertTitle>
          <AlertDescription>
            Requested: {a.requestedDocuments.map((t) => label(DOCUMENT_TYPE_LABELS, t)).join(', ')}
          </AlertDescription>
        </Alert>
      )}
      {a.status === 'rejected' && a.rejectionReason && (
        <Alert variant="destructive">
          <XCircle />
          <AlertTitle>Rejected</AlertTitle>
          <AlertDescription>{a.rejectionReason}</AlertDescription>
        </Alert>
      )}
      {canReview && pendingDocs > 0 && (
        <Alert>
          <AlertTriangle />
          <AlertTitle>
            {pendingDocs} document{pendingDocs > 1 ? 's' : ''} not reviewed yet
          </AlertTitle>
          <AlertDescription>Verify or reject the documents before deciding on the application.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Tabs value={tab} onValueChange={(v) => void setTab(v as (typeof TABS)[number])}>
            <div className="scrollbar-hidden overflow-x-auto border-b">
              <TabsList variant="line" className="gap-6 p-0 group-data-[orientation=horizontal]/tabs:h-11">
                <TabsTrigger value="documents" className={TAB_CLASS}>
                  Documents
                  {pendingDocs > 0 && (
                    <Badge
                      className="bg-warning ml-1 h-5 min-w-5 px-1.5 text-white"
                      aria-label={`${pendingDocs} pending`}
                    >
                      {pendingDocs}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="application" className={TAB_CLASS}>
                  Application form
                </TabsTrigger>
                <TabsTrigger value="timeline" className={TAB_CLASS}>
                  Timeline
                </TabsTrigger>
                <TabsTrigger value="activity" className={TAB_CLASS}>
                  Admin activity
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="documents" className="mt-4">
              {a.student ? (
                <DocumentsTab studentId={a.student.id} documents={a.documents} />
              ) : (
                <p className="text-muted-foreground text-sm">Student record not found.</p>
              )}
            </TabsContent>
            <TabsContent value="application" className="mt-4">
              <FormDataCard data={a.formData} reviewNotes={a.reviewNotes} />
            </TabsContent>
            <TabsContent value="timeline" className="mt-4">
              <Timeline admission={a} />
            </TabsContent>
            <TabsContent value="activity" className="mt-4">
              <ActivityTab entries={a.adminActivity} />
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-4">
          <StudentContactCard student={a.student} />
          <FeesCard admission={a} />
          <AdmissionPaymentsCard admission={a} />
        </div>
      </div>

      <RequestDocumentsDialog
        open={dialog === 'request'}
        onOpenChange={(open) => !open && setDialog(null)}
        pending={busy}
        preselected={rejectedTypes}
        onSubmit={(v) =>
          run(
            { type: 'request-documents', documentTypes: v.documentTypes, note: v.note },
            'Documents requested — the student has been notified',
          )
        }
      />
      <ReasonDialog
        open={dialog === 'approve'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Approve ${a.applicationNo}?`}
        description={
          a.feeSnapshot
            ? `The student is notified and can pay the fee (first installment ${formatINR(a.feeSnapshot.firstInstallment)}).`
            : 'The student is notified and can pay the fee.'
        }
        fieldLabel="Note"
        required={false}
        maxLength={1000}
        destructive={false}
        confirmLabel="Approve"
        pending={busy}
        onSubmit={(note) => run({ type: 'approve', note: note || undefined }, 'Application approved')}
      >
        {pendingDocs > 0 && (
          <Alert>
            <AlertTriangle />
            <AlertDescription>
              {pendingDocs} document{pendingDocs > 1 ? 's are' : ' is'} still pending review.
            </AlertDescription>
          </Alert>
        )}
      </ReasonDialog>
      <ReasonDialog
        open={dialog === 'reject'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Reject ${a.applicationNo}?`}
        description="The student sees this reason in the app. This cannot be undone."
        maxLength={1000}
        confirmLabel="Reject application"
        pending={busy}
        onSubmit={(reason) => run({ type: 'reject', reason }, 'Application rejected')}
      />
      <ReasonDialog
        open={dialog === 'enroll'}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Mark the student as enrolled?"
        description="This normally happens automatically once the first installment is paid. Use it for cases settled outside the app."
        fieldLabel="Note"
        required={false}
        maxLength={1000}
        destructive={false}
        confirmLabel="Mark enrolled"
        pending={busy}
        onSubmit={(note) => run({ type: 'enroll', note: note || undefined }, 'Student enrolled')}
      />
    </>
  );
}

function Summary({ label: text, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{text}</dt>
      <dd className="mt-1.5 text-sm font-medium">{children}</dd>
    </div>
  );
}

function FeesCard({ admission: a }: { admission: AdmissionDetail }) {
  const f = a.feeSnapshot;
  const rows: [string, number | null][] = f
    ? [
        ['Course fee', f.total],
        ['Registration fee', f.registrationFee],
        ['Per semester', f.perSemester],
        ['Total payable', f.payable],
        ['First installment', f.firstInstallment],
      ]
    : [];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Fees</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {f ? (
          <dl className="space-y-1.5">
            {rows
              .filter(([, v]) => v !== null)
              .map(([k, v]) => (
                <div
                  key={k}
                  className={cn('flex justify-between gap-2', k === 'Total payable' && 'border-t pt-2 font-semibold')}
                >
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="tabular font-medium">{formatINR(v ?? 0)}</dd>
                </div>
              ))}
            <p className="text-muted-foreground pt-1 text-xs">
              Fixed when the student submitted; later catalog changes do not apply.
            </p>
          </dl>
        ) : (
          <p className="text-muted-foreground">Fees are fixed when the student submits.</p>
        )}
      </CardContent>
    </Card>
  );
}

function renderValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) return formatDate(value);
  if (Array.isArray(value)) return value.map(renderValue).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function FormDataCard({ data, reviewNotes }: { data: Record<string, unknown> | null; reviewNotes: string | null }) {
  const entries = Object.entries(data ?? {});
  return (
    <Card>
      <CardContent className="space-y-4 text-sm">
        {entries.length ? (
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {entries.map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted-foreground text-xs">{humanize(k)}</dt>
                <dd className="break-words">{renderValue(v)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-muted-foreground">
            No extra answers on this application. Profile details are on the student page.
          </p>
        )}
        {reviewNotes && (
          <div className="border-t pt-3">
            <p className="text-muted-foreground text-xs">Approval note</p>
            <p>{reviewNotes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Timeline({ admission: a }: { admission: AdmissionDetail }) {
  const history = [...a.statusHistory].reverse();
  if (!history.length) return <p className="text-muted-foreground text-sm">No status changes yet.</p>;
  return (
    <Card className="py-0">
      <CardContent className="p-4">
        <ol className="relative space-y-5 border-l pl-6">
          {history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="relative">
              <span
                className="bg-primary ring-background absolute top-1.5 -left-7.25 size-2.5 rounded-full ring-4"
                aria-hidden
              />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={h.status} />
                <span className="text-muted-foreground text-xs">by {label(ACTOR_LABELS, h.byType)}</span>
              </div>
              {h.note && <p className="mt-1 text-sm">“{h.note}”</p>}
              <p className="text-muted-foreground text-xs">{formatDateTime(h.at)}</p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <div className="space-y-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-44" />
        </div>
      </div>
    </div>
  );
}
