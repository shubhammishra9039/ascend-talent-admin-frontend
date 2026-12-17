'use client';

import { AlertTriangle, ArrowLeft, Ban, CheckCircle2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { Can } from '@/components/common/can';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ReasonDialog } from '@/components/common/reason-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { ErrorState } from '@/components/feedback/error-state';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { label, MISSING_PROFILE_LABELS } from '@/config/labels';
import { formatDate, initials } from '@/lib/format';
import { useSetStudentBlocked, useStudent } from '../hooks';
import { StudentAdmissions } from '@/features/admissions/components/student-admissions';
import { StudentPayments } from '@/features/payments/components/student-payments';
import { ActivityTab } from './activity-tab';
import { CompletionBar } from './completion-bar';
import { DocumentsTab } from './documents-tab';
import { ProfileTab } from './profile-tab';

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
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link href="/students">
          <ArrowLeft /> All students
        </Link>
      </Button>

      <Card>
        <CardContent className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar className="size-14">
              <AvatarFallback className="bg-primary text-primary-foreground text-lg">{initials(name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1.5">
              <h1 className="truncate text-xl font-semibold">{name}</h1>
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="tabular font-medium">{student.studentCode}</span>
                <span>Joined {formatDate(student.createdAt)}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={student.verificationStatus} />
                <StatusBadge status={user.status} />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            <div className="w-full md:w-56">
              <p className="text-muted-foreground mb-1 text-xs">Profile completion</p>
              <CompletionBar value={student.profileCompletion} />
            </div>
            <Can permission="student:block">
              {blocked ? (
                <Button variant="outline" onClick={() => setDialog('unblock')}>
                  <CheckCircle2 /> Unblock account
                </Button>
              ) : (
                <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setDialog('block')}>
                  <Ban /> Block account
                </Button>
              )}
            </Can>
          </div>
        </CardContent>
      </Card>

      {student.missingProfileItems.length > 0 && (
        <Alert>
          <AlertTriangle />
          <AlertTitle>Profile incomplete</AlertTitle>
          <AlertDescription>
            Missing: {student.missingProfileItems.map((item) => label(MISSING_PROFILE_LABELS, item)).join(', ')}
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={tab} onValueChange={(v) => void setTab(v as (typeof TABS)[number])}>
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="documents">
            Documents
            {pendingDocs > 0 && (
              <Badge className="bg-warning ml-1 h-5 min-w-5 px-1.5 text-white" aria-label={`${pendingDocs} pending`}>
                {pendingDocs}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="admissions">Applications</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="activity">Admin activity</TabsTrigger>
        </TabsList>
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

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <Skeleton className="h-8 w-40" />
      <Card>
        <CardContent className="flex items-center gap-4">
          <Skeleton className="size-14 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Loader2 className="text-muted-foreground size-5 animate-spin" />
        </CardContent>
      </Card>
      <Skeleton className="h-9 w-72" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
