import { z } from 'zod';
import {
  DEGREE_LEVELS,
  DOCUMENT_TYPES,
  MIN_QUALIFICATIONS,
  PROGRAM_TYPES,
  STUDY_MODES,
  type CatalogKind,
} from '@/config/constants';
import type { CatalogDetail } from './types';

/**
 * Form shape for degrees and programs. Mirrors backend/src/modules/catalog/catalog.validation.ts.
 * Money fields hold integer paise; dates are "yyyy-mm-dd" strings from <input type="date">.
 */
const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters`);
const requiredText = (max: number) => z.string().trim().min(1, 'This field is required').max(max, `At most ${max} characters`);
const paise = z.number().int().min(0, 'Cannot be negative').max(100_000_000_00);

const intakeSchema = z
  .object({
    name: requiredText(50),
    startDate: z.string().min(1, 'Pick a start date'),
    applicationDeadline: z.string(),
    seats: z.number().int().min(0).max(100_000).optional(),
    schedule: optionalText(200),
  })
  .refine((i) => !i.applicationDeadline || i.applicationDeadline <= i.startDate, {
    message: 'Deadline must be on or before the start date',
    path: ['applicationDeadline'],
  });

export const catalogFormSchema = z
  .object({
    kind: z.enum(['degree', 'program']),
    title: requiredText(150),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .max(160)
      .refine((s) => !s || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s), 'Use lowercase letters, numbers and single hyphens'),
    shortDescription: optionalText(300),
    description: optionalText(5000),
    highlights: z.array(z.object({ value: requiredText(200) })).max(20),
    eligibilityText: optionalText(1000),
    minQualification: z.enum(MIN_QUALIFICATIONS).or(z.literal('')),
    minPercentage: z.number().min(0).max(100).optional(),
    mode: z.enum(STUDY_MODES),
    durationMonths: z.number({ error: 'Enter the duration' }).int().min(1, 'At least 1 month').max(120, 'At most 120 months'),
    specializations: z.array(z.string()).max(50),
    feesTotal: paise.optional().refine((v) => v !== undefined, 'Enter the total fee'),
    feesPerSemester: paise.optional(),
    feesRegistration: paise.optional(),
    emiAvailable: z.boolean(),
    requiredDocuments: z.array(z.enum(DOCUMENT_TYPES)),
    thumbnailFileId: z.string().nullable(),
    brochureFileId: z.string().nullable(),
    intakes: z
      .array(intakeSchema)
      .max(24)
      .refine((list) => new Set(list.map((i) => i.name.trim().toLowerCase())).size === list.length, 'Intake names must be unique'),
    isFeatured: z.boolean(),
    sortOrder: z.number().int().min(-10_000).max(10_000).optional(),
    // degree
    level: z.enum(DEGREE_LEVELS).or(z.literal('')),
    universityName: optionalText(150),
    accreditation: z.array(z.string()).max(20),
    universityLocation: optionalText(150),
    totalSemesters: z.number().int().min(1).max(20).optional(),
    curriculum: z.array(z.object({ semester: z.number().int().min(1).max(20), subjects: z.array(z.string()).max(30) })).max(20),
    // program
    type: z.enum(PROGRAM_TYPES).or(z.literal('')),
    category: optionalText(50),
    skillsCovered: z.array(z.string()).max(50),
    placementAssistance: z.boolean(),
    degreeId: z.string().nullable(),
  })
  .superRefine((v, ctx) => {
    const require = (ok: boolean, path: string, message: string) => {
      if (!ok) ctx.addIssue({ code: 'custom', path: [path], message });
    };
    if (v.kind === 'degree') {
      require(Boolean(v.level), 'level', 'Choose a level');
      require(Boolean(v.universityName), 'universityName', 'Enter the university name');
    } else {
      require(Boolean(v.type), 'type', 'Choose a program type');
      require(Boolean(v.category), 'category', 'Enter a category');
    }
  });

export type CatalogFormValues = z.infer<typeof catalogFormSchema>;

const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '');

export function emptyForm(kind: CatalogKind): CatalogFormValues {
  return {
    kind,
    title: '',
    slug: '',
    shortDescription: '',
    description: '',
    highlights: [],
    eligibilityText: '',
    minQualification: '',
    minPercentage: undefined,
    mode: 'online',
    durationMonths: kind === 'degree' ? 36 : 6,
    specializations: [],
    feesTotal: undefined,
    feesPerSemester: undefined,
    feesRegistration: undefined,
    emiAvailable: false,
    requiredDocuments: [],
    thumbnailFileId: null,
    brochureFileId: null,
    intakes: [],
    isFeatured: false,
    sortOrder: 0,
    level: '',
    universityName: '',
    accreditation: [],
    universityLocation: '',
    totalSemesters: undefined,
    curriculum: [],
    type: '',
    category: '',
    skillsCovered: [],
    placementAssistance: false,
    degreeId: null,
  };
}

export function toForm(kind: CatalogKind, d: CatalogDetail): CatalogFormValues {
  return {
    ...emptyForm(kind),
    title: d.title?.en ?? '',
    slug: d.slug,
    shortDescription: d.shortDescription?.en ?? '',
    description: d.description?.en ?? '',
    highlights: d.highlights.map((h) => ({ value: h.en })),
    eligibilityText: d.eligibility.text?.en ?? '',
    minQualification: (d.eligibility.minQualification as CatalogFormValues['minQualification']) ?? '',
    minPercentage: d.eligibility.minPercentage ?? undefined,
    mode: d.mode as CatalogFormValues['mode'],
    durationMonths: d.durationMonths,
    specializations: d.specializations,
    feesTotal: d.fees.total,
    feesPerSemester: d.fees.perSemester ?? undefined,
    feesRegistration: d.fees.registrationFee || undefined,
    emiAvailable: d.emiAvailable,
    requiredDocuments: d.requiredDocuments as CatalogFormValues['requiredDocuments'],
    thumbnailFileId: d.thumbnailFileId,
    brochureFileId: d.brochureFileId,
    intakes: d.intakes.map((i) => ({
      name: i.name,
      startDate: day(i.startDate),
      applicationDeadline: day(i.applicationDeadline),
      seats: i.seats ?? undefined,
      schedule: i.schedule ?? '',
    })),
    isFeatured: d.isFeatured,
    sortOrder: d.sortOrder,
    level: (d.level as CatalogFormValues['level']) ?? '',
    universityName: d.university?.name ?? '',
    accreditation: d.university?.accreditation ?? [],
    universityLocation: d.university?.location ?? '',
    totalSemesters: d.totalSemesters ?? undefined,
    curriculum: (d.curriculum ?? []).map((c, i) => ({ semester: c.semester ?? i + 1, subjects: c.subjects })),
    type: (d.type as CatalogFormValues['type']) ?? '',
    category: d.category ?? '',
    skillsCovered: d.skillsCovered ?? [],
    placementAssistance: d.placementAssistance ?? false,
    degreeId: d.degreeId ?? null,
  };
}

const en = (value: string) => (value.trim() ? { en: value.trim() } : undefined);

/**
 * Builds the API body. Empty optional fields are left out (the backend rejects empty strings).
 * File ids are only sent when they changed: the backend checks that a newly linked file belongs to the
 * admin who uploaded it, so re-sending a file another admin uploaded would fail.
 */
export function toPayload(v: CatalogFormValues, initial?: CatalogDetail) {
  const body: Record<string, unknown> = {
    title: { en: v.title.trim() },
    ...(v.slug ? { slug: v.slug } : {}),
    ...(en(v.shortDescription) ? { shortDescription: en(v.shortDescription) } : {}),
    ...(en(v.description) ? { description: en(v.description) } : {}),
    highlights: v.highlights.map((h) => ({ en: h.value.trim() })),
    eligibility: {
      ...(en(v.eligibilityText) ? { text: en(v.eligibilityText) } : {}),
      ...(v.minQualification ? { minQualification: v.minQualification } : {}),
      ...(v.minPercentage !== undefined ? { minPercentage: v.minPercentage } : {}),
    },
    mode: v.mode,
    durationMonths: v.durationMonths,
    specializations: v.specializations,
    fees: {
      total: v.feesTotal ?? 0,
      ...(v.feesPerSemester !== undefined ? { perSemester: v.feesPerSemester } : {}),
      ...(v.feesRegistration !== undefined ? { registrationFee: v.feesRegistration } : {}),
    },
    emiAvailable: v.emiAvailable,
    requiredDocuments: v.requiredDocuments,
    intakes: v.intakes.map((i) => ({
      name: i.name.trim(),
      startDate: i.startDate,
      ...(i.applicationDeadline ? { applicationDeadline: i.applicationDeadline } : {}),
      ...(i.seats !== undefined ? { seats: i.seats } : {}),
      ...(i.schedule.trim() ? { schedule: i.schedule.trim() } : {}),
    })),
    isFeatured: v.isFeatured,
    ...(v.sortOrder !== undefined ? { sortOrder: v.sortOrder } : {}),
  };

  if (v.thumbnailFileId !== (initial?.thumbnailFileId ?? null)) body.thumbnailFileId = v.thumbnailFileId;
  if (v.brochureFileId !== (initial?.brochureFileId ?? null)) body.brochureFileId = v.brochureFileId;

  if (v.kind === 'degree') {
    body.level = v.level;
    body.university = {
      name: v.universityName.trim(),
      accreditation: v.accreditation,
      ...(v.universityLocation.trim() ? { location: v.universityLocation.trim() } : {}),
    };
    if (v.totalSemesters !== undefined) body.totalSemesters = v.totalSemesters;
    body.curriculum = v.curriculum.filter((c) => c.subjects.length > 0);
  } else {
    body.type = v.type;
    body.category = v.category.trim();
    body.skillsCovered = v.skillsCovered;
    body.placementAssistance = v.placementAssistance;
    if (v.degreeId !== (initial?.degreeId ?? null)) body.degreeId = v.degreeId;
  }
  return body;
}

export function slugify(title: string) {
  return title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}
