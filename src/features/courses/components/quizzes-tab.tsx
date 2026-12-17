'use client';

import { ListChecks, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { StatusBadge } from '@/components/common/status-badge';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAssessments } from '../hooks';
import type { CourseDetail } from '../types';

export function QuizzesTab({ course }: { course: CourseDetail }) {
  const router = useRouter();
  const list = useAssessments(course.id);
  const lessonTitle = (id: string | null) =>
    id ? (course.sections.flatMap((s) => s.lessons).find((l) => l.id === id)?.title?.en ?? 'Deleted lesson') : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">A quiz linked to a quiz lesson completes that lesson when the student passes it.</p>
        <Button asChild>
          <Link href={`/courses/${course.id}/quizzes/new`}>
            <Plus /> New quiz
          </Link>
        </Button>
      </div>
      <Card className="py-0">
        {list.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : !list.data?.items.length ? (
          <EmptyState icon={ListChecks} title="No quizzes yet" description="Create a quiz, add questions, link it to a quiz lesson and publish it." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quiz</TableHead>
                <TableHead>Lesson</TableHead>
                <TableHead className="text-right">Questions</TableHead>
                <TableHead className="text-right">Pass mark</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.data.items.map((a) => (
                <TableRow key={a.id} className="cursor-pointer" onClick={() => router.push(`/courses/${course.id}/quizzes/${a.id}`)}>
                  <TableCell>
                    <p className="font-medium">{a.title}</p>
                    <p className="text-muted-foreground text-xs capitalize">
                      {a.type}
                      {a.timeLimitSec > 0 && ` · ${Math.round(a.timeLimitSec / 60)} min`}
                      {a.maxAttempts > 0 && ` · ${a.maxAttempts} attempt${a.maxAttempts > 1 ? 's' : ''}`}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm">{lessonTitle(a.lessonId) ?? <span className="text-muted-foreground">Not linked</span>}</TableCell>
                  <TableCell className="tabular text-right">
                    {a.questionCount} <span className="text-muted-foreground text-xs">({a.totalMarks} marks)</span>
                  </TableCell>
                  <TableCell className="tabular text-right">{a.passPercent}%</TableCell>
                  <TableCell>
                    <StatusBadge status={a.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
