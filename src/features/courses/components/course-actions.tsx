'use client';

import { Archive, Eye, EyeOff, Loader2, MoreHorizontal, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { CourseStatus } from '@/config/constants';
import { useDeleteCourse, useSetCourseStatus } from '../hooks';
import type { CourseDetail } from '../types';

const COPY: Record<CourseStatus, { verb: string; done: string; description: string }> = {
  published: { verb: 'Publish', done: 'published', description: 'Students see it in the app and can enrol or buy it.' },
  draft: { verb: 'Unpublish', done: 'moved back to draft', description: 'It disappears from the app. Enrolled students keep their access.' },
  archived: { verb: 'Archive', done: 'archived', description: 'It disappears from the app. Enrolled students keep their access.' },
};

type Pending = { type: 'status'; status: CourseStatus } | { type: 'delete' } | null;

/** Publish / unpublish / archive / delete on the course page header. */
export function CourseActions({ course, onDeleted }: { course: CourseDetail; onDeleted: () => void }) {
  const [pending, setPending] = useState<Pending>(null);
  const setStatus = useSetCourseStatus(course.id);
  const remove = useDeleteCourse();
  const busy = setStatus.isPending || remove.isPending;
  const title = course.title?.en ?? course.slug;
  const next: CourseStatus[] = course.status === 'draft' ? ['published', 'archived'] : course.status === 'published' ? ['draft', 'archived'] : ['draft'];
  const verb = (s: CourseStatus) => (course.status === 'archived' && s === 'draft' ? 'Restore as draft' : COPY[s].verb);
  const icon = (s: CourseStatus) => (s === 'published' ? <Eye /> : s === 'archived' ? <Archive /> : course.status === 'archived' ? <RotateCcw /> : <EyeOff />);
  const [primary, ...rest] = next;

  const confirm = () => {
    if (pending?.type === 'status') {
      setStatus.mutate(pending.status, {
        onSuccess: () => {
          toast.success(`${title} ${COPY[pending.status].done}`);
          setPending(null);
        },
        // e.g. "Publish at least one lesson before publishing the course"
        onError: (e) => toast.error(errorText(e)),
      });
    } else if (pending?.type === 'delete') {
      remove.mutate(course.id, {
        onSuccess: () => {
          toast.success(`${title} deleted`);
          setPending(null);
          onDeleted();
        },
        onError: (e) => toast.error(errorText(e)),
      });
    }
  };

  return (
    <>
      {primary && (
        <Button variant={primary === 'published' ? 'default' : 'outline'} disabled={busy} onClick={() => setPending({ type: 'status', status: primary })}>
          {busy ? <Loader2 className="animate-spin" /> : icon(primary)} {verb(primary)}
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="More actions" disabled={busy}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {rest.map((s) => (
            <DropdownMenuItem key={s} onSelect={() => setPending({ type: 'status', status: s })}>
              {icon(s)} {verb(s)}
            </DropdownMenuItem>
          ))}
          {rest.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem variant="destructive" disabled={course.status === 'published'} onSelect={() => setPending({ type: 'delete' })}>
            <Trash2 /> Delete{course.status === 'published' ? ' (unpublish first)' : ''}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending?.type === 'delete' ? 'Delete this course?' : pending ? `${verb(pending.status)} “${title}”?` : ''}
        description={
          pending?.type === 'delete'
            ? 'This cannot be undone. A course with active learners cannot be deleted — archive it instead.'
            : pending
              ? COPY[pending.status].description
              : undefined
        }
        confirmLabel={pending?.type === 'delete' ? 'Delete' : pending ? verb(pending.status) : ''}
        destructive={pending?.type === 'delete'}
        pending={busy}
        onConfirm={confirm}
      />
    </>
  );
}
