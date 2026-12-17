'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowDown, ArrowLeft, ArrowUp, Eye, EyeOff, Loader2, Plus, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch, type Control, type UseFormReturn } from 'react-hook-form';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { PageHeader } from '@/components/common/page-header';
import { StatusBadge } from '@/components/common/status-badge';
import { FormSection } from '@/components/forms/form-section';
import { NumberInput } from '@/components/forms/number-input';
import { ErrorState } from '@/components/feedback/error-state';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { QUESTION_TYPES } from '@/config/constants';
import { QUESTION_TYPE_LABELS, label } from '@/config/labels';
import { ApiError, errorText } from '@/lib/api/errors';
import { useAssessment, useCourse, useDeleteAssessment, useSaveAssessment, useSetAssessmentStatus } from '../hooks';
import { emptyQuizForm, newQuestion, quizFormSchema, toQuizForm, toQuizPayload, type QuizFormValues } from '../quiz-form';
import type { Assessment, CourseDetail } from '../types';
import { QuizAttempts } from './quiz-attempts';

const NONE = '__none__';

/** /courses/[id]/quizzes/new and /courses/[id]/quizzes/[quizId] */
export function QuizBuilderView({ courseId, quizId, lessonId }: { courseId: string; quizId: string | null; lessonId: string | null }) {
  const course = useCourse(courseId);
  const quiz = useAssessment(quizId);

  if (course.isLoading || quiz.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (course.isError || !course.data || (quizId && (quiz.isError || !quiz.data))) {
    return (
      <Card>
        <ErrorState error={course.error ?? quiz.error} onRetry={() => void (course.isError ? course.refetch() : quiz.refetch())} />
      </Card>
    );
  }
  return <QuizBuilder course={course.data} quiz={quiz.data ?? null} lessonId={lessonId} />;
}

function QuizBuilder({ course, quiz, lessonId }: { course: CourseDetail; quiz: Assessment | null; lessonId: string | null }) {
  const router = useRouter();
  const save = useSaveAssessment(course.id, quiz?.id ?? null);
  const setStatus = useSetAssessmentStatus(course.id, quiz?.id ?? '');
  const remove = useDeleteAssessment(course.id);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const form = useForm<QuizFormValues>({
    resolver: zodResolver(quizFormSchema),
    defaultValues: quiz ? toQuizForm(quiz) : emptyQuizForm(lessonId),
  });
  const { control } = form;
  const questions = useFieldArray({ control, name: 'questions' });
  const watched = useWatch({ control, name: 'questions' });
  const totalMarks = watched.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const dirty = form.formState.isDirty;
  const back = `/courses/${course.id}?tab=quizzes`;

  // Quiz lessons that are free, or already linked to this quiz.
  const quizLessons = course.sections
    .flatMap((s) => s.lessons.map((l) => ({ ...l, sectionTitle: s.title?.en })))
    .filter((l) => l.type === 'quiz' && (!l.assessmentId || l.assessmentId === quiz?.id));

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const onSubmit = (v: QuizFormValues) =>
    save.mutate(toQuizPayload(v, quiz ?? undefined), {
      onSuccess: (saved) => {
        form.reset(toQuizForm(saved));
        toast.success(quiz ? 'Quiz saved' : 'Quiz created as a draft');
        if (!quiz) router.replace(`/courses/${course.id}/quizzes/${saved.id}`);
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        for (const d of error.details) {
          const path = d.field?.replace(/^body\./, '');
          if (path === 'title' || path === 'lessonId') form.setError(path, { message: d.message });
        }
      },
    });

  const changeStatus = (status: 'draft' | 'published') =>
    setStatus.mutate(status, {
      onSuccess: () => toast.success(status === 'published' ? 'Quiz published' : 'Quiz unpublished'),
      onError: (e) => toast.error(errorText(e)),
    });

  const serverError = save.error instanceof ApiError ? save.error : null;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link href={back}>
          <ArrowLeft /> {course.title?.en}
        </Link>
      </Button>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            {quiz ? quiz.title : 'New quiz'}
            {quiz && <StatusBadge status={quiz.status} />}
          </span>
        }
        description={quiz ? `${quiz.questions.length} questions · ${quiz.totalMarks} marks` : 'Saved as a draft. Publish it when the questions are ready.'}
        actions={
          quiz && (
            <>
              {quiz.status === 'draft' ? (
                <Button disabled={setStatus.isPending || dirty} title={dirty ? 'Save your changes first' : undefined} onClick={() => changeStatus('published')}>
                  {setStatus.isPending ? <Loader2 className="animate-spin" /> : <Eye />} Publish
                </Button>
              ) : (
                <Button variant="outline" disabled={setStatus.isPending} onClick={() => changeStatus('draft')}>
                  {setStatus.isPending ? <Loader2 className="animate-spin" /> : <EyeOff />} Unpublish
                </Button>
              )}
              <Button variant="outline" size="icon" aria-label="Delete quiz" className="text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 />
              </Button>
            </>
          )
        }
      />
      {quiz?.status === 'published' && (
        <Alert>
          <AlertCircle />
          <AlertDescription>This quiz is live. Changing correct answers does not re-grade attempts already submitted.</AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pb-24" noValidate>
          {serverError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{serverError.message}</AlertDescription>
            </Alert>
          )}
          <FormSection title="Settings">
            <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
              <FormField
                control={control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input maxLength={200} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kind</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="quiz">Quiz</SelectItem>
                        <SelectItem value="exam">Exam</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={control}
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instructions (optional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} maxLength={2000} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="lessonId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Quiz lesson</FormLabel>
                  <Select value={field.value ?? NONE} onValueChange={(v) => field.onChange(v === NONE ? null : v)}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NONE}>Not linked (practice only)</SelectItem>
                      {quizLessons.map((l) => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.sectionTitle} · {l.title?.en}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {quizLessons.length ? 'Passing the quiz completes this lesson.' : 'Add a lesson of type “Quiz” in the curriculum to link it here.'}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={control}
                name="passPercent"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pass mark (%)</FormLabel>
                    <FormControl>
                      <NumberInput min={0} max={100} value={field.value} onChange={(v) => field.onChange(v)} onBlur={field.onBlur} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="timeLimitMin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time limit (minutes)</FormLabel>
                    <FormControl>
                      <NumberInput min={0} max={360} placeholder="No limit" value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="maxAttempts"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max attempts</FormLabel>
                    <FormControl>
                      <NumberInput min={0} max={100} placeholder="Unlimited" value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={control}
              name="shuffleQuestions"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} />
                  </FormControl>
                  <FormLabel className="font-normal">Shuffle question order for each attempt</FormLabel>
                </FormItem>
              )}
            />
          </FormSection>

          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">
              Questions <span className="text-muted-foreground text-sm font-normal">· {questions.fields.length} · {totalMarks} marks</span>
            </h2>
          </div>
          {form.formState.errors.questions?.root?.message && <p className="text-destructive text-sm">{form.formState.errors.questions.root.message}</p>}

          {questions.fields.map((item, index) => (
            <QuestionCard
              key={item.id}
              form={form}
              index={index}
              count={questions.fields.length}
              onMove={(to) => questions.move(index, to)}
              onRemove={() => questions.remove(index)}
            />
          ))}

          <Button type="button" variant="outline" disabled={questions.fields.length >= 200} onClick={() => questions.append(newQuestion())}>
            <Plus /> Add question
          </Button>

          <div className="bg-background/95 supports-[backdrop-filter]:bg-background/80 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur md:left-[var(--sidebar-width)]">
            <div className="mx-auto flex max-w-7xl items-center justify-end gap-2 px-4 py-3 md:px-6">
              {dirty && <span className="text-muted-foreground mr-auto text-sm">Unsaved changes</span>}
              <Button type="button" variant="outline" disabled={save.isPending} onClick={() => (dirty && quiz ? form.reset(toQuizForm(quiz)) : router.push(back))}>
                {dirty && quiz ? 'Discard changes' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={save.isPending || (Boolean(quiz) && !dirty)}>
                {save.isPending && <Loader2 className="animate-spin" />}
                {quiz ? 'Save quiz' : 'Create quiz'}
              </Button>
            </div>
          </div>
        </form>
      </Form>

      {quiz && <QuizAttempts quizId={quiz.id} />}

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this quiz?"
        description="A quiz that students have already attempted cannot be deleted — unpublish it instead."
        confirmLabel="Delete quiz"
        destructive
        pending={remove.isPending}
        onConfirm={() =>
          quiz &&
          remove.mutate(quiz.id, {
            onSuccess: () => {
              toast.success('Quiz deleted');
              router.replace(back);
            },
            onError: (e) => {
              toast.error(errorText(e));
              setConfirmDelete(false);
            },
          })
        }
      />
    </div>
  );
}

function QuestionCard({
  form,
  index,
  count,
  onMove,
  onRemove,
}: {
  form: UseFormReturn<QuizFormValues>;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const control: Control<QuizFormValues> = form.control;
  const options = useFieldArray({ control, name: `questions.${index}.options` });
  const type = useWatch({ control, name: `questions.${index}.type` });
  const optionValues = useWatch({ control, name: `questions.${index}.options` });
  const optionsError = form.formState.errors.questions?.[index]?.options;

  const setCorrect = (optionIndex: number, checked: boolean) => {
    if (type === 'multiple') {
      form.setValue(`questions.${index}.options.${optionIndex}.isCorrect`, checked, { shouldDirty: true, shouldValidate: true });
      return;
    }
    // One correct answer: selecting one clears the others.
    optionValues.forEach((_, i) =>
      form.setValue(`questions.${index}.options.${i}.isCorrect`, i === optionIndex, { shouldDirty: true, shouldValidate: true }),
    );
  };

  const changeType = (next: QuizFormValues['questions'][number]['type']) => {
    form.setValue(`questions.${index}.type`, next, { shouldDirty: true });
    if (next === 'true_false') {
      options.replace(newQuestion('true_false').options);
    } else if (next === 'single' && optionValues.filter((o) => o.isCorrect).length > 1) {
      const first = optionValues.findIndex((o) => o.isCorrect);
      optionValues.forEach((_, i) => form.setValue(`questions.${index}.options.${i}.isCorrect`, i === first, { shouldDirty: true }));
    }
  };

  return (
    <Card className="gap-3 p-4">
      <div className="flex items-start gap-2">
        <span className="text-muted-foreground tabular mt-2 w-7 text-sm font-medium">Q{index + 1}</span>
        <div className="flex-1 space-y-3">
          <FormField
            control={control}
            name={`questions.${index}.text`}
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Textarea rows={2} maxLength={2000} placeholder="Question" aria-label={`Question ${index + 1}`} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex flex-wrap gap-3">
            <Select value={type} onValueChange={(v) => changeType(v as typeof type)}>
              <SelectTrigger className="w-[220px]" aria-label="Question type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {QUESTION_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {label(QUESTION_TYPE_LABELS, t)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormField
              control={control}
              name={`questions.${index}.marks`}
              render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormLabel className="text-muted-foreground font-normal">Marks</FormLabel>
                  <FormControl>
                    <NumberInput min={0} max={100} step="0.5" className="w-20" value={field.value} onChange={(v) => field.onChange(v ?? 0)} />
                  </FormControl>
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-2" role="group" aria-label="Options">
            <p className="text-muted-foreground text-xs">
              {type === 'multiple' ? 'Tick every correct option.' : 'Tick the correct option.'}
            </p>
            {options.fields.map((opt, i) => (
              <div key={opt.id} className="flex items-center gap-2">
                <Checkbox
                  checked={optionValues[i]?.isCorrect ?? false}
                  onCheckedChange={(v) => setCorrect(i, Boolean(v))}
                  aria-label={`Option ${i + 1} is correct`}
                  className={type === 'multiple' ? '' : 'rounded-full'}
                />
                <FormField
                  control={control}
                  name={`questions.${index}.options.${i}.text`}
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input maxLength={500} placeholder={`Option ${i + 1}`} disabled={type === 'true_false'} {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                {type !== 'true_false' && (
                  <Button type="button" variant="ghost" size="icon" aria-label="Remove option" disabled={options.fields.length <= 2} onClick={() => options.remove(i)}>
                    <X />
                  </Button>
                )}
              </div>
            ))}
            {(optionsError?.root?.message ?? optionsError?.message) && (
              <p className="text-destructive text-sm">{optionsError?.root?.message ?? optionsError?.message}</p>
            )}
            {Array.isArray(optionsError) && optionsError.some((e) => e?.text) && <p className="text-destructive text-sm">Fill in every option.</p>}
            {type !== 'true_false' && (
              <Button type="button" variant="ghost" size="sm" disabled={options.fields.length >= 8} onClick={() => options.append({ text: '', isCorrect: false })}>
                <Plus /> Add option
              </Button>
            )}
          </div>

          <FormField
            control={control}
            name={`questions.${index}.explanation`}
            render={({ field }) => (
              <FormItem>
                <FormControl>
                  <Input maxLength={2000} placeholder="Explanation shown after submitting (optional)" {...field} />
                </FormControl>
              </FormItem>
            )}
          />
        </div>
        <div className="flex flex-col">
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Move question up" disabled={index === 0} onClick={() => onMove(index - 1)}>
            <ArrowUp />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Move question down" disabled={index === count - 1} onClick={() => onMove(index + 1)}>
            <ArrowDown />
          </Button>
          <Button type="button" variant="ghost" size="icon" className="text-destructive size-8" aria-label="Delete question" onClick={onRemove}>
            <Trash2 />
          </Button>
        </div>
      </div>
    </Card>
  );
}
