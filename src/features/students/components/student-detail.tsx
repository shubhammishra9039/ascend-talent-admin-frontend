'use client';

import { AlertTriangle, ArrowLeft, Ban, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { Can } from '@/components/common/can';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ProfileBanner } from '@/components/common/profile-banner';
import { ReasonDialog } from '@/components/common/reason-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { ErrorState } from '@/components/feedback/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { label, MISSING_PROFILE_LABELS } from '@/config/labels';
import { formatDate } from '@/lib/format';
import { useSetStudentBlocked, useStudent } from '../hooks';
import { StudentAdmissions } from '@/features/admissions/components/student-admissions';
import { StudentPayments } from '@/features/payments/components/student-payments';
import { ActivityTab } from './activity-tab';
import { CompletionBar } from './completion-bar';
import { DocumentsTab } from './documents-tab';
import { ProfileTab } from './profile-tab';

/** Underlined tabs in the brand colour, sitting on the row's bottom border. */
const TAB_CLASS =
  'px-0 data-[state=active]:text-primary dark:data-[state=active]:text-primary after:bg-primary group-data-[orientation=horizontal]/tabs:after:bottom-0';

const TABS = ['profile', 'documents', 'admissions', 'payments', 'activity'] as const;

export function StudentDetailView({ id }: { id: string }) {
  const query = useStudent(id);
  const setBlocked = useSetStudentBlocked(id);
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('profile'));
  const [dialog, setDialog] = useState<'block' | 'unblock' | null>(null);

  if (query.isLoading) return <DetailSkeleton />;
  if (query.isError || !query.data) {
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    );
  }

  const { user, student, documents, adminActivity } = query.data;
  const name = `${user.firstName} ${user.lastName}`.trim();
  const blocked = user.status === 'blocked';
  const pendingDocs = documents.filter((d) => d.status === 'pending').length;

  const changeBlocked = (next: boolean, reason?: string) =>
    setBlocked.mutate(
      { blocked: next, reason: reason || undefined },
      {
        onSuccess: () => {
          toast.success(next ? `${name} has been blocked` : `${name} has been unblocked`);
          setDialog(null);
        },
        onError: (e) => toast.error(errorText(e)),
      },
    );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" className="-ml-2" asChild>
          <Link href="/students">
            <ArrowLeft /> All students
          </Link>
        </Button>
        <Can permission="student:block">
          {blocked ? (
            <Button variant="outline" size="sm" onClick={() => setDialog('unblock')}>
              <CheckCircle2 /> Unblock account
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setDialog('block')}
            >
              <Ban /> Block account
            </Button>
          )}
        </Can>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <ProfileBanner
          as="h1"
          name={name}
          subtitle={
            <span className="tabular">
              {student.studentCode} · Joined {formatDate(student.createdAt)}
            </span>
          }
        />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 p-5 sm:p-6 lg:grid-cols-4">
          <Summary label="Verification">
            <StatusBadge status={student.verificationStatus} />
          </Summary>
          <Summary label="Account">
            <StatusBadge status={user.status} />
          </Summary>
          <Summary label="Documents">
            {documents.length ? `${documents.length} uploaded` : 'None uploaded'}
            {pendingDocs > 0 && <span className="text-warning"> · {pendingDocs} to review</span>}
          </Summary>
          <Summary label="Profile completion">
            <CompletionBar value={student.profileCompletion} className="max-w-56" />
          </Summary>
        </dl>
        {student.missingProfileItems.length > 0 && (
          <p className="bg-muted/50 flex gap-2.5 border-t px-5 py-3 text-sm sm:px-6">
            <AlertTriangle className="text-warning mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              <span className="font-medium">Profile incomplete.</span>{' '}
              <span className="text-muted-foreground">
                Missing: {student.missingProfileItems.map((item) => label(MISSING_PROFILE_LABELS, item)).join(', ')}
              </span>
            </span>
          </p>
        )}
      </Card>

      <Tabs value={tab} onValueChange={(v) => void setTab(v as (typeof TABS)[number])}>
        <div className="overflow-x-auto border-b">
          <TabsList variant="line" className="gap-6 p-0 group-data-[orientation=horizontal]/tabs:h-11">
            <TabsTrigger value="profile" className={TAB_CLASS}>
              Profile
            </TabsTrigger>
            <TabsTrigger value="documents" className={TAB_CLASS}>
              Documents
              {pendingDocs > 0 && (
                <Badge className="bg-warning ml-1 h-5 min-w-5 px-1.5 text-white" aria-label={`${pendingDocs} pending`}>
                  {pendingDocs}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="admissions" className={TAB_CLASS}>
              Applications
            </TabsTrigger>
            <TabsTrigger value="payments" className={TAB_CLASS}>
              Payments
            </TabsTrigger>
            <TabsTrigger value="activity" className={TAB_CLASS}>
              Admin activity
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="profile" className="mt-4">
          <ProfileTab data={query.data} />
        </TabsContent>
        <TabsContent value="documents" className="mt-4">
          <DocumentsTab studentId={id} documents={documents} />
        </TabsContent>
        <TabsContent value="admissions" className="mt-4">
          <StudentAdmissions studentId={id} />
        </TabsContent>
        <TabsContent value="payments" className="mt-4">
          <StudentPayments studentId={id} />
        </TabsContent>
        <TabsContent value="activity" className="mt-4">
          <ActivityTab entries={adminActivity} />
        </TabsContent>
      </Tabs>

      <ReasonDialog
        open={dialog === 'block'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Block ${name}?`}
        description="The student is signed out of the app immediately and cannot sign in until unblocked."
        confirmLabel="Block account"
        required={false}
        pending={setBlocked.isPending}
        onSubmit={(reason) => changeBlocked(true, reason)}
      />
      <ConfirmDialog
        open={dialog === 'unblock'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Unblock ${name}?`}
        description="The student can sign in again and will be notified."
        confirmLabel="Unblock account"
        pending={setBlocked.isPending}
        onConfirm={() => changeBlocked(false)}
      />
    </>
  );
}

function Summary({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="mt-1.5 text-sm font-medium">{children}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-60 w-full rounded-xl" />
      <Skeleton className="h-9 w-72" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
