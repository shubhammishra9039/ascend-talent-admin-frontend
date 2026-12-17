'use client';

import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  FileText,
  FileVideo,
  ListChecks,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { EmptyState } from '@/components/feedback/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { LessonType } from '@/config/constants';
import { LESSON_TYPE_LABELS, label } from '@/config/labels';
import { formatDuration } from '../form';
import { useSectionActions } from '../hooks';
import type { CourseDetail, Lesson, Section } from '../types';
import { LessonSheet } from './lesson-sheet';

const TYPE_ICONS: Record<LessonType, typeof FileVideo> = { video: FileVideo, article: Newspaper, pdf: FileText, quiz: ListChecks };

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
};

type Editing = { mode: 'new'; sectionId: string } | { mode: 'edit'; lesson: Lesson } | null;

export function CurriculumTab({ course }: { course: CourseDetail }) {
  const actions = useSectionActions(course.id);
  const [newSection, setNewSection] = useState('');
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<Section | null>(null);
  const busy = actions.reorder.isPending || actions.reorderLessons.isPending;
  const totalLessons = course.sections.reduce((n, s) => n + s.lessons.length, 0);
  const published = course.sections.reduce((n, s) => n + s.lessons.filter((l) => l.status === 'published').length, 0);

  const addSection = () => {
    const title = newSection.trim();
    if (!title) return;
    actions.add.mutate(title, {
      onSuccess: () => {
        setNewSection('');
        toast.success('Section added');
      },
      onError: (e) => toast.error(errorText(e)),
    });
  };

  const reorderSections = (from: number, to: number) =>
    actions.reorder.mutate(move(course.sections, from, to).map((s) => s.id), { onError: (e) => toast.error(errorText(e)) });

  const reorderLessons = (section: Section, from: number, to: number) =>
    actions.reorderLessons.mutate(
      { sectionId: section.id, lessonIds: move(section.lessons, from, to).map((l) => l.id) },
      { onError: (e) => toast.error(errorText(e)) },
    );

  return (
    <div className="space-y-4">
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span>
          {course.sections.length} section{course.sections.length === 1 ? '' : 's'} · {totalLessons} lesson{totalLessons === 1 ? '' : 's'} ({published}{' '}
          published)
        </span>
        <span>Total published duration: {formatDuration(course.totalDurationSec)}</span>
        {busy && <Loader2 className="size-4 animate-spin" />}
      </div>

      {course.sections.length === 0 && (
        <Card>
          <EmptyState icon={ListChecks} title="No sections yet" description="Add a section (e.g. “Getting started”), then add lessons to it." />
        </Card>
      )}

      {course.sections.map((section, index) => (
        <SectionCard
          key={section.id}
          section={section}
          index={index}
          count={course.sections.length}
          disabled={busy}
          onMove={(to) => reorderSections(index, to)}
          onMoveLesson={(from, to) => reorderLessons(section, from, to)}
          onRename={(title) =>
            actions.rename.mutate({ sectionId: section.id, title }, { onSuccess: () => toast.success('Section renamed'), onError: (e) => toast.error(errorText(e)) })
          }
          renaming={actions.rename.isPending}
          onDelete={() => setDeleting(section)}
          onAddLesson={() => setEditing({ mode: 'new', sectionId: section.id })}
          onOpenLesson={(lesson) => setEditing({ mode: 'edit', lesson })}
        />
      ))}

      <Card>
        <CardContent className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={newSection}
            onChange={(e) => setNewSection(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSection();
              }
            }}
            maxLength={150}
            placeholder="New section title, e.g. Getting started"
            aria-label="New section title"
          />
          <Button onClick={addSection} disabled={!newSection.trim() || actions.add.isPending}>
            {actions.add.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Add section
          </Button>
        </CardContent>
      </Card>

      <LessonSheet
        course={course}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        lesson={editing?.mode === 'edit' ? editing.lesson : null}
        sectionId={editing?.mode === 'new' ? editing.sectionId : editing?.mode === 'edit' ? editing.lesson.sectionId : ''}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete section “${deleting?.title?.en ?? ''}”?`}
        description={
          deleting?.lessons.length
            ? 'This section still has lessons. Move or delete them first — the server will refuse otherwise.'
            : 'The section is removed from the course.'
        }
        confirmLabel="Delete section"
        destructive
        pending={actions.remove.isPending}
        onConfirm={() =>
          deleting &&
          actions.remove.mutate(deleting.id, {
            onSuccess: () => {
              toast.success('Section deleted');
              setDeleting(null);
            },
            onError: (e) => toast.error(errorText(e)),
          })
        }
      />
    </div>
  );
}

function SectionCard({
  section,
  index,
  count,
  disabled,
  onMove,
  onMoveLesson,
  onRename,
  renaming,
  onDelete,
  onAddLesson,
  onOpenLesson,
}: {
  section: Section;
  index: number;
  count: number;
  disabled: boolean;
  onMove: (to: number) => void;
  onMoveLesson: (from: number, to: number) => void;
  onRename: (title: string) => void;
  renaming: boolean;
  onDelete: () => void;
  onAddLesson: () => void;
  onOpenLesson: (lesson: Lesson) => void;
}) {
  const [title, setTitle] = useState<string | null>(null);

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="bg-muted/40 flex flex-row items-center gap-2 border-b px-4 py-3">
        <span className="text-muted-foreground tabular w-6 text-sm">{index + 1}.</span>
        {title === null ? (
          <p className="min-w-0 flex-1 truncate font-medium">{section.title?.en}</p>
        ) : (
          <form
            className="flex flex-1 gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              if (title.trim() && title.trim() !== section.title?.en) onRename(title.trim());
              setTitle(null);
            }}
          >
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} autoFocus aria-label="Section title" className="h-8" />
            <Button type="submit" size="icon" variant="ghost" className="size-8" aria-label="Save title">
              <Check />
            </Button>
            <Button type="button" size="icon" variant="ghost" className="size-8" aria-label="Cancel" onClick={() => setTitle(null)}>
              <X />
            </Button>
          </form>
        )}
        <div className="flex shrink-0 items-center">
          <Button variant="ghost" size="icon" className="size-8" aria-label="Rename section" disabled={renaming} onClick={() => setTitle(section.title?.en ?? '')}>
            <Pencil />
          </Button>
          <Button variant="ghost" size="icon" className="size-8" aria-label="Move section up" disabled={disabled || index === 0} onClick={() => onMove(index - 1)}>
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon" className="size-8" aria-label="Move section down" disabled={disabled || index === count - 1} onClick={() => onMove(index + 1)}>
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon" className="text-destructive size-8" aria-label="Delete section" onClick={onDelete}>
            <Trash2 />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y">
          {section.lessons.map((lesson, i) => {
            const Icon = TYPE_ICONS[lesson.type];
            return (
              <li key={lesson.id} className="hover:bg-muted/40 flex items-center gap-3 px-4 py-2.5">
                <Icon className="text-muted-foreground size-4 shrink-0" aria-label={label(LESSON_TYPE_LABELS, lesson.type)} />
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onOpenLesson(lesson)}>
                  <p className="truncate text-sm font-medium hover:underline">{lesson.title?.en}</p>
                  <p className="text-muted-foreground text-xs">
                    {label(LESSON_TYPE_LABELS, lesson.type)}
                    {lesson.durationSec > 0 && ` · ${formatDuration(lesson.durationSec)}`}
                    {lesson.type === 'quiz' && !lesson.assessmentId && ' · no quiz linked yet'}
                  </p>
                </button>
                {lesson.isPreview && (
                  <Badge variant="outline" className="gap-1">
                    <Eye className="size-3" /> Free preview
                  </Badge>
                )}
                <StatusBadge status={lesson.status} />
                <div className="flex shrink-0">
                  <Button variant="ghost" size="icon" className="size-7" aria-label="Move lesson up" disabled={disabled || i === 0} onClick={() => onMoveLesson(i, i - 1)}>
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    aria-label="Move lesson down"
                    disabled={disabled || i === section.lessons.length - 1}
                    onClick={() => onMoveLesson(i, i + 1)}
                  >
                    <ArrowDown />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="px-4 py-2">
          <Button variant="ghost" size="sm" onClick={onAddLesson}>
            <Plus /> Add lesson
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
