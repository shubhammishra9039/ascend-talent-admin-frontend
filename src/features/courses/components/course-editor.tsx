'use client';

import { AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { PageHeader } from '@/components/common/page-header';
import { StatusBadge } from '@/components/common/status-badge';
import { ErrorState } from '@/components/feedback/error-state';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatINR, formatRelative } from '@/lib/format';
import { useCourse } from '../hooks';
import { CourseActions } from './course-actions';
import { CourseForm } from './course-form';
import { CurriculumTab } from './curriculum-tab';
import { LearnersTab } from './learners-tab';
import { QuizzesTab } from './quizzes-tab';

const TABS = ['details', 'curriculum', 'quizzes', 'learners'] as const;

function BackLink() {
  return (
    <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
      <Link href="/courses">
        <ArrowLeft /> All courses
      </Link>
    </Button>
  );
}

export function NewCourse() {
  return (
    <div className="space-y-4">
      <BackLink />
      <PageHeader title="New course" description="Saved as a draft. Next you add sections and lessons, then publish." />
      <CourseForm />
    </div>
  );
}

export function CourseEditor({ id }: { id: string }) {
  const router = useRouter();
  const course = useCourse(id);
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('details'));

  if (course.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-10 w-96" />
        <Skeleton className="h-9 w-80" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (course.isError || !course.data) {
    return (
      <div className="space-y-4">
        <BackLink />
        <Card>
          <ErrorState error={course.error} onRetry={() => void course.refetch()} />
        </Card>
      </div>
    );
  }

  const c = course.data;
  const noPublished = c.totalLessons === 0;
  return (
    <div className="space-y-4">
      <BackLink />
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <span className="truncate">{c.title?.en ?? c.slug}</span>
            <StatusBadge status={c.status} />
          </span>
        }
        description={`${c.isFree ? 'Free' : formatINR(c.price)} · ${c.activeEnrollments} learner${c.activeEnrollments === 1 ? '' : 's'} · updated ${formatRelative(c.updatedAt)}`}
        actions={<CourseActions course={c} onDeleted={() => router.replace('/courses')} />}
      />
      {c.status === 'draft' && noPublished && (
        <Alert>
          <AlertTriangle />
          <AlertDescription>Publish at least one lesson in the Curriculum tab before publishing the course.</AlertDescription>
        </Alert>
      )}
      <Tabs value={tab} onValueChange={(v) => void setTab(v as (typeof TABS)[number])}>
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
          <TabsTrigger value="learners">Learners</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-4">
          <CourseForm initial={c} />
        </TabsContent>
        <TabsContent value="curriculum" className="mt-4">
          <CurriculumTab course={c} />
        </TabsContent>
        <TabsContent value="quizzes" className="mt-4">
          <QuizzesTab course={c} />
        </TabsContent>
        <TabsContent value="learners" className="mt-4">
          <LearnersTab course={c} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
