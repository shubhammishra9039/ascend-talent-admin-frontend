'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { FileUpload } from '@/components/forms/file-upload';
import { FormSection } from '@/components/forms/form-section';
import { MoneyInput } from '@/components/forms/money-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { COURSE_LANGUAGES, COURSE_LEVELS } from '@/config/constants';
import { COURSE_LANGUAGE_LABELS, COURSE_LEVEL_LABELS, label } from '@/config/labels';
import { slugify } from '@/features/catalog/form';
import { ApiError } from '@/lib/api/errors';
import { formatINR } from '@/lib/format';
import { courseFormSchema, emptyCourseForm, toCourseForm, toCoursePayload, type CourseFormValues } from '../form';
import { useSaveCourse } from '../hooks';
import type { CourseDetail } from '../types';

const SERVER_FIELDS: Record<string, FieldPath<CourseFormValues>> = {
  'title.en': 'title',
  slug: 'slug',
  category: 'category',
  price: 'price',
  'instructor.name': 'instructorName',
  thumbnailFileId: 'thumbnailFileId',
};

type CheckName = 'isFree' | 'certificateEnabled' | 'isFeatured';

export function CourseForm({ initial }: { initial?: CourseDetail }) {
  const router = useRouter();
  const save = useSaveCourse(initial?.id ?? null);
  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: initial ? toCourseForm(initial) : emptyCourseForm(),
    mode: 'onTouched',
  });
  const { control } = form;
  const highlights = useFieldArray({ control, name: 'highlights' });
  const title = useWatch({ control, name: 'title' });
  const isFree = useWatch({ control, name: 'isFree' });
  const price = useWatch({ control, name: 'price' });
  const dirty = form.formState.isDirty;

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const onSubmit = (values: CourseFormValues) =>
    save.mutate(toCoursePayload(values, initial), {
      onSuccess: (course) => {
        form.reset(toCourseForm(course));
        if (initial) toast.success('Course saved');
        else {
          toast.success('Course created as a draft — now add sections and lessons');
          router.replace(`/courses/${course.id}?tab=curriculum`);
        }
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        for (const d of error.details) {
          const field = SERVER_FIELDS[d.field?.replace(/^body\./, '') ?? ''];
          if (field) form.setError(field, { message: d.message });
        }
      },
    });

  const serverError = save.error instanceof ApiError ? save.error : null;

  const check = (name: CheckName, text: string, description?: string) => (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex items-start gap-2 space-y-0">
          <FormControl>
            <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} className="mt-0.5" />
          </FormControl>
          <div className="space-y-0.5">
            <FormLabel className="font-normal">{text}</FormLabel>
            {description && <FormDescription>{description}</FormDescription>}
          </div>
        </FormItem>
      )}
    />
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pb-24" noValidate>
        {serverError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{serverError.message}</AlertDescription>
          </Alert>
        )}

        <FormSection title="Basics">
          <FormField
            control={control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input maxLength={150} placeholder="e.g. React for Beginners" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>URL slug</FormLabel>
                <FormControl>
                  <Input maxLength={160} placeholder={slugify(title) || 'generated-from-title'} {...field} />
                </FormControl>
                <FormDescription>Leave empty to generate it from the title.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              control={control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <Input maxLength={50} placeholder="e.g. Web development" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="level"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Level</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COURSE_LEVELS.map((l) => (
                        <SelectItem key={l} value={l}>
                          {label(COURSE_LEVEL_LABELS, l)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="language"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Language</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {COURSE_LANGUAGES.map((l) => (
                        <SelectItem key={l} value={l}>
                          {label(COURSE_LANGUAGE_LABELS, l)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={control}
            name="shortDescription"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Short description</FormLabel>
                <FormControl>
                  <Textarea rows={2} maxLength={300} {...field} />
                </FormControl>
                <FormDescription>Shown on course cards in the app (up to 300 characters).</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full description</FormLabel>
                <FormControl>
                  <Textarea rows={6} maxLength={5000} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">What students will learn</p>
              <Button type="button" variant="outline" size="sm" disabled={highlights.fields.length >= 20} onClick={() => highlights.append({ value: '' })}>
                <Plus /> Add point
              </Button>
            </div>
            {highlights.fields.map((item, index) => (
              <FormField
                key={item.id}
                control={control}
                name={`highlights.${index}.value`}
                render={({ field }) => (
                  <FormItem>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input maxLength={200} aria-label={`Point ${index + 1}`} {...field} />
                      </FormControl>
                      <Button type="button" variant="ghost" size="icon" aria-label="Remove point" onClick={() => highlights.remove(index)}>
                        <Trash2 />
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
          </div>
        </FormSection>

        <FormSection title="Instructor">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={control}
              name="instructorName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name (optional)</FormLabel>
                  <FormControl>
                    <Input maxLength={100} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={control}
              name="instructorBio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Short bio (optional)</FormLabel>
                  <FormControl>
                    <Input maxLength={500} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection title="Price & certificate">
          {check('isFree', 'Free course', 'Students enrol without paying.')}
          {!isFree && (
            <FormField
              control={control}
              name="price"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel>Price</FormLabel>
                  <FormControl>
                    <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                  </FormControl>
                  {price ? <FormDescription>{formatINR(price)}</FormDescription> : null}
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {check('certificateEnabled', 'Certificate on completion', 'A PDF certificate is issued when the student finishes every lesson.')}
        </FormSection>

        <FormSection title="Media & listing">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              control={control}
              name="thumbnailFileId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Thumbnail image</FormLabel>
                  <FileUpload purpose="catalog_image" label="Image" value={field.value} onChange={field.onChange} previewUrl={initial?.thumbnailUrl} />
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="pt-6">{check('isFeatured', 'Featured — shown first in the app')}</div>
          </div>
        </FormSection>

        <div className="bg-background/95 supports-[backdrop-filter]:bg-background/80 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur md:left-[var(--sidebar-width)]">
          <div className="mx-auto flex max-w-7xl items-center justify-end gap-2 px-4 py-3 md:px-6">
            {dirty && <span className="text-muted-foreground mr-auto text-sm">Unsaved changes</span>}
            <Button
              type="button"
              variant="outline"
              disabled={save.isPending}
              onClick={() => (dirty && initial ? form.reset(toCourseForm(initial)) : router.push('/courses'))}
            >
              {dirty && initial ? 'Discard changes' : 'Cancel'}
            </Button>
            <Button type="submit" disabled={save.isPending || (Boolean(initial) && !dirty)}>
              {save.isPending && <Loader2 className="animate-spin" />}
              {initial ? 'Save changes' : 'Create course'}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  );
}
