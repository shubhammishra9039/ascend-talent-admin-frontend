'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, BookOpen, ImageIcon, IndianRupee, ListChecks, Plus, Trash2, UserRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { FileUpload } from '@/components/forms/file-upload';
import { FormActions } from '@/components/forms/form-actions';
import { FormColumns, FormEmpty, FormSection } from '@/components/forms/form-section';
import { MoneyInput } from '@/components/forms/money-input';
import { ToggleField } from '@/components/forms/toggle-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {serverError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{serverError.message}</AlertDescription>
          </Alert>
        )}

        <FormColumns
          aside={
            <>
              <FormSection icon={IndianRupee} title="Price & certificate" description="What students pay and receive.">
                <ToggleField
                  control={control}
                  name="isFree"
                  label="Free course"
                  description="Students enrol without paying."
                />
                {!isFree && (
                  <FormField
                    control={control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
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
                <ToggleField
                  control={control}
                  name="certificateEnabled"
                  label="Certificate on completion"
                  description="A PDF certificate is issued when the student finishes every lesson."
                />
              </FormSection>

              <FormSection icon={ImageIcon} title="Media & listing" description="How it appears in the app.">
                <FormField
                  control={control}
                  name="thumbnailFileId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Thumbnail image</FormLabel>
                      <FileUpload
                        purpose="catalog_image"
                        label="Image"
                        value={field.value}
                        onChange={field.onChange}
                        previewUrl={initial?.thumbnailUrl}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <ToggleField
                  control={control}
                  name="isFeatured"
                  label="Featured"
                  description="Shown first in the app."
                />
              </FormSection>
            </>
          }
        >
          <FormSection icon={BookOpen} title="Basics" description="The name and summary students see first.">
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
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-3">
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
                    <Textarea rows={6} maxLength={5000} className="min-h-32" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection
            icon={ListChecks}
            title="What students will learn"
            description="Short points shown on the course page."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={highlights.fields.length >= 20}
                onClick={() => highlights.append({ value: '' })}
              >
                <Plus /> Add point
              </Button>
            }
          >
            {highlights.fields.length === 0 && (
              <FormEmpty>No points yet, e.g. &quot;Build and publish your own website&quot;.</FormEmpty>
            )}
            {highlights.fields.length > 0 && (
              <div className="space-y-3">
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
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Remove point"
                            onClick={() => highlights.remove(index)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            )}
          </FormSection>

          <FormSection icon={UserRound} title="Instructor" description="Optional. Shown on the course page.">
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
              <FormField
                control={control}
                name="instructorName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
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
                    <FormLabel>Short bio</FormLabel>
                    <FormControl>
                      <Input maxLength={500} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </FormSection>
        </FormColumns>

        <FormActions
          status={dirty ? 'Unsaved changes' : initial ? undefined : 'Saved as a draft first'}
          cancelLabel={dirty && initial ? 'Discard changes' : 'Cancel'}
          onCancel={() => (dirty && initial ? form.reset(toCourseForm(initial)) : router.push('/courses'))}
          submitLabel={initial ? 'Save changes' : 'Create course'}
          submitDisabled={Boolean(initial) && !dirty}
          pending={save.isPending}
        />
      </form>
    </Form>
  );
}
