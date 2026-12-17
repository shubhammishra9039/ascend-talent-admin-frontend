'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { FileUpload } from '@/components/forms/file-upload';
import { NumberInput } from '@/components/forms/number-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { LESSON_TYPES, VIDEO_SOURCES } from '@/config/constants';
import { LESSON_TYPE_LABELS, VIDEO_SOURCE_LABELS, label } from '@/config/labels';
import { ApiError, errorText } from '@/lib/api/errors';
import { useDeleteLesson, useSaveLesson } from '../hooks';
import type { CourseDetail, Lesson } from '../types';

const schema = z
  .object({
    title: z.string().trim().min(1, 'This field is required').max(200),
    type: z.enum(LESSON_TYPES),
    sectionId: z.string().min(1),
    publish: z.boolean(),
    isPreview: z.boolean(),
    durationMin: z.number().min(0).max(24 * 60).optional(),
    videoSource: z.enum(VIDEO_SOURCES),
    videoFileId: z.string().nullable(),
    videoUrl: z.string().trim().max(500),
    content: z.string().max(50_000, 'At most 50,000 characters'),
    pdfFileId: z.string().nullable(),
    attachments: z.array(z.object({ fileId: z.string().nullable() })).max(10),
    hasQuiz: z.boolean(),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (v.type === 'video' && v.videoSource !== 'upload' && v.videoUrl && !/^https?:\/\/\S+$/i.test(v.videoUrl)) issue('videoUrl', 'Enter a full link starting with https://');
    if (!v.publish) return;
    // Same rules the backend checks before publishing.
    if (v.type === 'video' && !(v.videoSource === 'upload' ? v.videoFileId : v.videoUrl)) issue(v.videoSource === 'upload' ? 'videoFileId' : 'videoUrl', 'A published video lesson needs a video');
    if (v.type === 'article' && !v.content.trim()) issue('content', 'A published article needs content');
    if (v.type === 'pdf' && !v.pdfFileId) issue('pdfFileId', 'A published PDF lesson needs a PDF');
    if (v.type === 'quiz' && !v.hasQuiz) issue('publish', 'Create the quiz for this lesson first (Quizzes tab), then publish');
  });
type Values = z.infer<typeof schema>;

function toValues(lesson: Lesson | null, sectionId: string): Values {
  return {
    title: lesson?.title?.en ?? '',
    type: lesson?.type ?? 'video',
    sectionId: lesson?.sectionId ?? sectionId,
    publish: lesson?.status === 'published',
    isPreview: lesson?.isPreview ?? false,
    durationMin: lesson?.durationSec ? Math.round((lesson.durationSec / 60) * 10) / 10 : undefined,
    videoSource: lesson?.video?.source ?? 'upload',
    videoFileId: lesson?.video?.fileId ?? null,
    videoUrl: lesson?.video?.url ?? '',
    content: lesson?.content ?? '',
    pdfFileId: lesson?.pdfFileId ?? null,
    attachments: (lesson?.attachmentFileIds ?? []).map((fileId) => ({ fileId })),
    hasQuiz: Boolean(lesson?.assessmentId),
  };
}

/**
 * Body for POST /admin/lessons or PATCH /admin/lessons/:id.
 * Files are only sent when they changed: the backend checks that newly linked files were uploaded by this admin.
 */
function toPayload(v: Values, lesson: Lesson | null) {
  const body: Record<string, unknown> = {
    title: { en: v.title.trim() },
    type: v.type,
    status: v.publish ? 'published' : 'draft',
    isPreview: v.isPreview,
    durationSec: Math.round((v.durationMin ?? 0) * 60),
  };
  if (!lesson || v.sectionId !== lesson.sectionId) body.sectionId = v.sectionId;
  if (v.type === 'video') {
    if (v.videoSource === 'upload') {
      if (v.videoFileId && (v.videoFileId !== lesson?.video?.fileId || lesson?.video?.source !== 'upload')) {
        body.video = { source: 'upload', fileId: v.videoFileId };
      }
    } else if (v.videoUrl && (v.videoUrl !== lesson?.video?.url || v.videoSource !== lesson?.video?.source)) {
      body.video = { source: v.videoSource, url: v.videoUrl };
    }
  }
  if (v.type === 'article' && v.content.trim() !== (lesson?.content ?? '')) body.content = v.content.trim();
  if (v.type === 'pdf' && v.pdfFileId && v.pdfFileId !== lesson?.pdfFileId) body.pdfFileId = v.pdfFileId;
  const attachments = v.attachments.map((a) => a.fileId).filter((id): id is string => Boolean(id));
  if (attachments.join() !== (lesson?.attachmentFileIds ?? []).join()) body.attachmentFileIds = attachments;
  return body;
}

export function LessonSheet({
  course,
  open,
  onOpenChange,
  lesson,
  sectionId,
}: {
  course: CourseDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lesson: Lesson | null;
  sectionId: string;
}) {
  const save = useSaveLesson(course.id, lesson?.id ?? null);
  const remove = useDeleteLesson(course.id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(lesson, sectionId) });
  const { control } = form;
  const attachments = useFieldArray({ control, name: 'attachments' });
  const type = useWatch({ control, name: 'type' });
  const videoSource = useWatch({ control, name: 'videoSource' });

  useEffect(() => {
    if (open) {
      form.reset(toValues(lesson, sectionId));
      save.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset when the sheet opens for another lesson
  }, [open, lesson?.id, sectionId]);

  const onSubmit = (v: Values) =>
    save.mutate(toPayload(v, lesson), {
      onSuccess: () => {
        toast.success(lesson ? 'Lesson saved' : 'Lesson added');
        onOpenChange(false);
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        const map: Record<string, keyof Values> = {
          'body.video': 'videoFileId',
          'body.video.source': 'videoFileId',
          'body.content': 'content',
          'body.pdfFileId': 'pdfFileId',
          'body.status': 'publish',
          'body.title.en': 'title',
        };
        for (const d of error.details) {
          const field = d.field ? map[d.field] : undefined;
          if (field) form.setError(field, { message: d.message });
        }
      },
    });

  const serverError = save.error instanceof ApiError ? save.error : null;

  return (
    <Sheet open={open} onOpenChange={(next) => !save.isPending && onOpenChange(next)}>
      <SheetContent className="flex w-full flex-col gap-0 sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle>{lesson ? 'Edit lesson' : 'New lesson'}</SheetTitle>
          <SheetDescription>{course.title?.en}</SheetDescription>
        </SheetHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex min-h-0 flex-1 flex-col" noValidate>
            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {serverError && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertDescription>{serverError.message}</AlertDescription>
                </Alert>
              )}
              <FormField
                control={control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input maxLength={200} autoFocus {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {LESSON_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {label(LESSON_TYPE_LABELS, t)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="sectionId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Section</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {course.sections.map((s) => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.title?.en}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )}
                />
              </div>

              {type === 'video' && (
                <>
                  <FormField
                    control={control}
                    name="videoSource"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Video</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {VIDEO_SOURCES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {label(VIDEO_SOURCE_LABELS, s)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                  {videoSource === 'upload' ? (
                    <FormField
                      control={control}
                      name="videoFileId"
                      render={({ field }) => (
                        <FormItem>
                          <FileUpload purpose="lesson_video" label="Video" value={field.value} onChange={field.onChange} />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : (
                    <FormField
                      control={control}
                      name="videoUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input type="url" maxLength={500} placeholder="https://" {...field} />
                          </FormControl>
                          {videoSource === 'youtube' && <FormDescription>Use an unlisted video so it only plays inside the app.</FormDescription>}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </>
              )}

              {type === 'article' && (
                <FormField
                  control={control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Article</FormLabel>
                      <FormControl>
                        <Textarea rows={14} maxLength={50_000} className="font-mono text-sm" {...field} />
                      </FormControl>
                      <FormDescription>Markdown: # Heading, **bold**, - list, [link](https://…)</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {type === 'pdf' && (
                <FormField
                  control={control}
                  name="pdfFileId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>PDF</FormLabel>
                      <FileUpload purpose="lesson_attachment" label="PDF" value={field.value} onChange={field.onChange} />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {type === 'quiz' && (
                <Alert>
                  <AlertDescription className="space-y-2">
                    {lesson?.assessmentId ? (
                      <>
                        <p>Students complete this lesson by passing its quiz.</p>
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/courses/${course.id}/quizzes/${lesson.assessmentId}`}>
                            <ExternalLink /> Open quiz
                          </Link>
                        </Button>
                      </>
                    ) : lesson ? (
                      <>
                        <p>No quiz is linked yet. Create one for this lesson, then publish the lesson.</p>
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/courses/${course.id}/quizzes/new?lessonId=${lesson.id}`}>
                            <Plus /> Create quiz
                          </Link>
                        </Button>
                      </>
                    ) : (
                      <p>Save the lesson as a draft first, then create its quiz.</p>
                    )}
                  </AlertDescription>
                </Alert>
              )}

              <FormField
                control={control}
                name="durationMin"
                render={({ field }) => (
                  <FormItem className="max-w-40">
                    <FormLabel>Duration (minutes)</FormLabel>
                    <FormControl>
                      <NumberInput min={0} step="0.5" value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Attachments (PDF)</p>
                  <Button type="button" variant="outline" size="sm" disabled={attachments.fields.length >= 10} onClick={() => attachments.append({ fileId: null })}>
                    <Plus /> Add
                  </Button>
                </div>
                {attachments.fields.map((item, index) => (
                  <div key={item.id} className="flex items-start gap-2">
                    <div className="flex-1">
                      <FormField
                        control={control}
                        name={`attachments.${index}.fileId`}
                        render={({ field }) => <FileUpload purpose="lesson_attachment" label="Attachment" value={field.value} onChange={field.onChange} />}
                      />
                    </div>
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove attachment" onClick={() => attachments.remove(index)}>
                      <Trash2 />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t pt-4">
                {(['publish', 'isPreview'] as const).map((name) => (
                  <FormField
                    key={name}
                    control={control}
                    name={name}
                    render={({ field }) => (
                      <FormItem className="flex items-start gap-2 space-y-0">
                        <FormControl>
                          <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} className="mt-0.5" />
                        </FormControl>
                        <div className="space-y-0.5">
                          <FormLabel className="font-normal">{name === 'publish' ? 'Published' : 'Free preview'}</FormLabel>
                          <FormDescription>
                            {name === 'publish' ? 'Students see published lessons only.' : 'Anyone can watch it without enrolling.'}
                          </FormDescription>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>
            <SheetFooter className="flex-row justify-between border-t">
              {lesson ? (
                <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2 /> Delete
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button type="button" variant="outline" disabled={save.isPending} onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending && <Loader2 className="animate-spin" />}
                  {lesson ? 'Save lesson' : 'Add lesson'}
                </Button>
              </div>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this lesson?"
        description="Students lose their progress on it. This cannot be undone."
        confirmLabel="Delete lesson"
        destructive
        pending={remove.isPending}
        onConfirm={() =>
          lesson &&
          remove.mutate(lesson.id, {
            onSuccess: () => {
              toast.success('Lesson deleted');
              setConfirmDelete(false);
              onOpenChange(false);
            },
            onError: (e) => toast.error(errorText(e)),
          })
        }
      />
    </Sheet>
  );
}
