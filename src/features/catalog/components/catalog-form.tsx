'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Clock,
  FileCheck2,
  ImageIcon,
  IndianRupee,
  ListOrdered,
  ListTree,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch, type Control, type FieldPath } from 'react-hook-form';
import { toast } from 'sonner';
import { FileUpload } from '@/components/forms/file-upload';
import { FormActions } from '@/components/forms/form-actions';
import { FormColumns, FormEmpty, FormSection } from '@/components/forms/form-section';
import { MoneyInput } from '@/components/forms/money-input';
import { NumberInput } from '@/components/forms/number-input';
import { TagsInput } from '@/components/forms/tags-input';
import { ToggleField } from '@/components/forms/toggle-field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  DEGREE_LEVELS,
  DOCUMENT_TYPES,
  MIN_QUALIFICATIONS,
  PROGRAM_TYPES,
  STUDY_MODES,
  type CatalogKind,
} from '@/config/constants';
import {
  DEGREE_LEVEL_LABELS,
  DOCUMENT_TYPE_LABELS,
  EDUCATION_LEVEL_LABELS,
  label,
  PROGRAM_TYPE_LABELS,
  STUDY_MODE_LABELS,
} from '@/config/labels';
import { ApiError } from '@/lib/api/errors';
import { formatINR } from '@/lib/format';
import { useCatalogList, useSaveCatalogItem } from '../hooks';
import { catalogFormSchema, emptyForm, slugify, toForm, toPayload, type CatalogFormValues } from '../form';
import type { CatalogDetail } from '../types';

const NONE = '__none__';

/** Backend validation paths → form field names, so server errors show next to the right input. */
const SERVER_FIELDS: Record<string, FieldPath<CatalogFormValues>> = {
  'title.en': 'title',
  slug: 'slug',
  mode: 'mode',
  durationMonths: 'durationMonths',
  'fees.total': 'feesTotal',
  'fees.perSemester': 'feesPerSemester',
  'fees.registrationFee': 'feesRegistration',
  level: 'level',
  'university.name': 'universityName',
  type: 'type',
  category: 'category',
  degreeId: 'degreeId',
  thumbnailFileId: 'thumbnailFileId',
  brochureFileId: 'brochureFileId',
};

export function CatalogForm({ kind, initial }: { kind: CatalogKind; initial?: CatalogDetail }) {
  const router = useRouter();
  const save = useSaveCatalogItem(kind, initial?.id ?? null);
  const noun = kind === 'degree' ? 'degree' : 'program';
  const listPath = kind === 'degree' ? '/degrees' : '/programs';

  const form = useForm<CatalogFormValues>({
    resolver: zodResolver(catalogFormSchema),
    defaultValues: initial ? toForm(kind, initial) : emptyForm(kind),
    mode: 'onTouched',
  });
  const { control } = form;
  const highlights = useFieldArray({ control, name: 'highlights' });
  const intakes = useFieldArray({ control, name: 'intakes' });
  const curriculum = useFieldArray({ control, name: 'curriculum' });
  const title = useWatch({ control, name: 'title' });
  const feesTotal = useWatch({ control, name: 'feesTotal' });
  const dirty = form.formState.isDirty;

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const onSubmit = (values: CatalogFormValues) =>
    save.mutate(toPayload(values, initial), {
      onSuccess: (detail) => {
        if (initial) {
          toast.success(`${detail.title?.en ?? 'Changes'} saved`);
          form.reset(toForm(kind, detail));
        } else {
          toast.success(`${detail.title?.en} created as a draft`);
          form.reset(toForm(kind, detail));
          router.replace(`${listPath}/${detail.id}`);
        }
      },
      onError: (error) => {
        if (!(error instanceof ApiError)) return;
        for (const d of error.details) {
          const key = d.field?.replace(/^body\./, '') ?? '';
          const field = SERVER_FIELDS[key];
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
            <AlertDescription>
              <p>{serverError.message}</p>
              {serverError.details.length > 0 && (
                <ul className="mt-1 list-disc pl-4">
                  {serverError.details.map((d, i) => (
                    <li key={i}>
                      {d.field ? `${d.field.replace(/^body\./, '')}: ` : ''}
                      {d.message}
                    </li>
                  ))}
                </ul>
              )}
            </AlertDescription>
          </Alert>
        )}

        <FormColumns
          aside={
            <>
              <FormSection icon={ImageIcon} title="Media" description="Shown in the app.">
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
                <FormField
                  control={control}
                  name="brochureFileId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Brochure (PDF)</FormLabel>
                      <FileUpload
                        purpose="catalog_brochure"
                        label="Brochure"
                        value={field.value}
                        onChange={field.onChange}
                        previewUrl={initial?.brochureUrl}
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </FormSection>

              <FormSection icon={ListOrdered} title="Listing" description="Where it appears in the app.">
                <ToggleField
                  control={control}
                  name="isFeatured"
                  label="Featured"
                  description="Shown first in the app."
                />
                <FormField
                  control={control}
                  name="sortOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sort order</FormLabel>
                      <FormControl>
                        <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                      </FormControl>
                      <FormDescription>Lower numbers appear first among featured items.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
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
                    <Input
                      maxLength={150}
                      placeholder={kind === 'degree' ? 'e.g. MBA in Finance' : 'e.g. Full Stack Web Development'}
                      {...field}
                    />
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
                  <FormDescription>
                    Leave empty to generate it from the title. Used in the app&apos;s links.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {kind === 'degree' ? <DegreeBasics control={control} /> : <ProgramBasics control={control} />}
            <FormField
              control={control}
              name="shortDescription"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Short description</FormLabel>
                  <FormControl>
                    <Textarea rows={2} maxLength={300} {...field} />
                  </FormControl>
                  <FormDescription>Shown on cards in the app (up to 300 characters).</FormDescription>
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

          <FormSection icon={Clock} title="Study details" description="How it is taught and how long it takes.">
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
              <FormField
                control={control}
                name="mode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mode</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {STUDY_MODES.map((m) => (
                          <SelectItem key={m} value={m}>
                            {label(STUDY_MODE_LABELS, m)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="durationMonths"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (months)</FormLabel>
                    <FormControl>
                      <NumberInput
                        min={1}
                        max={120}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={control}
              name="specializations"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Specializations</FormLabel>
                  <FormControl>
                    <TagsInput
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="e.g. Finance — press Enter to add"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Highlights</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={highlights.fields.length >= 20}
                  onClick={() => highlights.append({ value: '' })}
                >
                  <Plus /> Add highlight
                </Button>
              </div>
              {highlights.fields.length === 0 && (
                <FormEmpty>Short selling points, e.g. &quot;UGC approved&quot;.</FormEmpty>
              )}
              {highlights.fields.map((item, index) => (
                <FormField
                  key={item.id}
                  control={control}
                  name={`highlights.${index}.value`}
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex gap-2">
                        <FormControl>
                          <Input maxLength={200} aria-label={`Highlight ${index + 1}`} {...field} />
                        </FormControl>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove highlight"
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
          </FormSection>

          <FormSection
            icon={IndianRupee}
            title="Fees"
            description="Amounts in rupees. Students pay the registration fee plus the course fee."
          >
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-3">
              <FormField
                control={control}
                name="feesTotal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total course fee</FormLabel>
                    <FormControl>
                      <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                    </FormControl>
                    {feesTotal !== undefined && <FormDescription>{formatINR(feesTotal)}</FormDescription>}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="feesPerSemester"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Per semester (optional)</FormLabel>
                    <FormControl>
                      <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                    </FormControl>
                    <FormDescription>Enables paying in installments.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="feesRegistration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Registration fee (optional)</FormLabel>
                    <FormControl>
                      <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <ToggleField control={control} name="emiAvailable" label="EMI available" />
          </FormSection>

          <FormSection icon={UserCheck} title="Eligibility" description="Who can apply.">
            <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
              <FormField
                control={control}
                name="minQualification"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Minimum qualification</FormLabel>
                    <Select value={field.value || NONE} onValueChange={(v) => field.onChange(v === NONE ? '' : v)}>
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NONE}>Not specified</SelectItem>
                        {MIN_QUALIFICATIONS.map((q) => (
                          <SelectItem key={q} value={q}>
                            {label(EDUCATION_LEVEL_LABELS, q)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="minPercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Minimum percentage</FormLabel>
                    <FormControl>
                      <NumberInput
                        min={0}
                        max={100}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={control}
              name="eligibilityText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Eligibility details</FormLabel>
                  <FormControl>
                    <Textarea rows={3} maxLength={1000} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>

          <FormSection
            icon={CalendarDays}
            title="Intakes"
            description="Students can apply while an intake's deadline (or start date) is in the future."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={intakes.fields.length >= 24}
                onClick={() =>
                  intakes.append({ name: '', startDate: '', applicationDeadline: '', seats: undefined, schedule: '' })
                }
              >
                <Plus /> Add intake
              </Button>
            }
          >
            {intakes.fields.length === 0 && (
              <FormEmpty>No intakes yet. Students cannot apply until one is open.</FormEmpty>
            )}
            {form.formState.errors.intakes?.root?.message && (
              <p className="text-destructive text-sm">{form.formState.errors.intakes.root.message}</p>
            )}
            {intakes.fields.map((item, index) => (
              <div
                key={item.id}
                className="bg-muted/30 grid items-start gap-x-4 gap-y-5 rounded-lg border p-4 sm:grid-cols-2"
              >
                <div className="flex items-center justify-between sm:col-span-2">
                  <p className="text-sm font-semibold">Intake {index + 1}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove intake ${index + 1}`}
                    onClick={() => intakes.remove(index)}
                  >
                    <Trash2 />
                  </Button>
                </div>
                <FormField
                  control={control}
                  name={`intakes.${index}.name`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input maxLength={50} placeholder="e.g. July 2027" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name={`intakes.${index}.seats`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Seats (optional)</FormLabel>
                      <FormControl>
                        <NumberInput min={0} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name={`intakes.${index}.startDate`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Starts</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name={`intakes.${index}.applicationDeadline`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Apply by (optional)</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name={`intakes.${index}.schedule`}
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Schedule (optional)</FormLabel>
                      <FormControl>
                        <Input maxLength={200} placeholder="e.g. Weekends, 10am–1pm" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            ))}
          </FormSection>

          {kind === 'degree' && (
            <FormSection
              icon={ListTree}
              title="Curriculum"
              description="Subjects per semester."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={curriculum.fields.length >= 20}
                  onClick={() => curriculum.append({ semester: curriculum.fields.length + 1, subjects: [] })}
                >
                  <Plus /> Add semester
                </Button>
              }
            >
              {curriculum.fields.length === 0 && <FormEmpty>No semesters added yet.</FormEmpty>}
              {curriculum.fields.map((item, index) => (
                <div key={item.id} className="bg-muted/30 flex items-start gap-3 rounded-lg border p-4">
                  <FormField
                    control={control}
                    name={`curriculum.${index}.semester`}
                    render={({ field }) => (
                      <FormItem className="w-24 shrink-0">
                        <FormLabel>Semester</FormLabel>
                        <FormControl>
                          <NumberInput min={1} max={20} value={field.value} onChange={(v) => field.onChange(v ?? 1)} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={control}
                    name={`curriculum.${index}.subjects`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormLabel>Subjects</FormLabel>
                        <FormControl>
                          <TagsInput
                            value={field.value}
                            onChange={field.onChange}
                            maxLength={150}
                            maxItems={30}
                            placeholder="Subject name — press Enter"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="mt-5.5"
                    aria-label="Remove semester"
                    onClick={() => curriculum.remove(index)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </FormSection>
          )}

          <FormSection
            icon={FileCheck2}
            title="Required documents"
            description="Students must attach these before they can submit an application."
          >
            <FormField
              control={control}
              name="requiredDocuments"
              render={({ field }) => (
                <FormItem>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {DOCUMENT_TYPES.map((type) => {
                      const checked = field.value.includes(type);
                      return (
                        <label
                          key={type}
                          className="hover:bg-muted/50 has-data-[state=checked]:border-primary/40 has-data-[state=checked]:bg-primary/5 flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors"
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) =>
                              field.onChange(v ? [...field.value, type] : field.value.filter((t) => t !== type))
                            }
                          />
                          {label(DOCUMENT_TYPE_LABELS, type)}
                        </label>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormSection>
        </FormColumns>

        <FormActions
          status={dirty ? 'Unsaved changes' : initial ? undefined : 'Saved as a draft first'}
          cancelLabel={dirty && initial ? 'Discard changes' : 'Cancel'}
          onCancel={() => (dirty && initial ? form.reset(toForm(kind, initial)) : router.push(listPath))}
          submitLabel={initial ? 'Save changes' : `Create ${noun}`}
          submitDisabled={Boolean(initial) && !dirty}
          pending={save.isPending}
        />
      </form>
    </Form>
  );
}

function DegreeBasics({ control }: { control: Control<CatalogFormValues> }) {
  return (
    <>
      <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
        <FormField
          control={control}
          name="level"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Level</FormLabel>
              <Select value={field.value || undefined} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a level" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {DEGREE_LEVELS.map((l) => (
                    <SelectItem key={l} value={l}>
                      {label(DEGREE_LEVEL_LABELS, l)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="totalSemesters"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Total semesters (optional)</FormLabel>
              <FormControl>
                <NumberInput min={1} max={20} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
        <FormField
          control={control}
          name="universityName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>University</FormLabel>
              <FormControl>
                <Input maxLength={150} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="universityLocation"
          render={({ field }) => (
            <FormItem>
              <FormLabel>University location (optional)</FormLabel>
              <FormControl>
                <Input maxLength={150} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={control}
        name="accreditation"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Accreditation</FormLabel>
            <FormControl>
              <TagsInput
                value={field.value}
                onChange={field.onChange}
                maxLength={50}
                maxItems={20}
                placeholder="e.g. UGC, NAAC A+ — press Enter"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}

function ProgramBasics({ control }: { control: Control<CatalogFormValues> }) {
  // Programs can be linked to a degree; offer the latest 100 degrees.
  const degrees = useCatalogList('degree', { page: 1, limit: 100 });
  return (
    <>
      <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
        <FormField
          control={control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Program type</FormLabel>
              <Select value={field.value || undefined} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {PROGRAM_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {label(PROGRAM_TYPE_LABELS, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <FormControl>
                <Input maxLength={50} placeholder="e.g. Software" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <FormField
        control={control}
        name="degreeId"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Linked degree (optional)</FormLabel>
            <Select value={field.value ?? NONE} onValueChange={(v) => field.onChange(v === NONE ? null : v)}>
              <FormControl>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={degrees.isLoading ? 'Loading degrees…' : 'None'} />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value={NONE}>None</SelectItem>
                {degrees.data?.items.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.title?.en ?? d.slug}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="skillsCovered"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Skills covered</FormLabel>
            <FormControl>
              <TagsInput
                value={field.value}
                onChange={field.onChange}
                maxLength={50}
                placeholder="e.g. React — press Enter"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <ToggleField control={control} name="placementAssistance" label="Placement assistance included" />
    </>
  );
}
