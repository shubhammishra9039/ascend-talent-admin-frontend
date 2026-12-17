import { z } from 'zod';
import { COURSE_LANGUAGES, COURSE_LEVELS } from '@/config/constants';
import type { CourseDetail } from './types';

/** Mirrors backend/src/modules/lms/lms.validation.ts (courseShape). Price is integer paise; 0 = free. */
const optionalText = (max: number) => z.string().trim().max(max, `At most ${max} characters`);
const requiredText = (max: number) => z.string().trim().min(1, 'This field is required').max(max, `At most ${max} characters`);

export const courseFormSchema = z
  .object({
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
    category: requiredText(50),
    level: z.enum(COURSE_LEVELS),
    language: z.enum(COURSE_LANGUAGES),
    instructorName: optionalText(100),
    instructorBio: optionalText(500),
    isFree: z.boolean(),
    price: z.number().int().min(0).max(100_000_000).optional(),
    certificateEnabled: z.boolean(),
    isFeatured: z.boolean(),
    thumbnailFileId: z.string().nullable(),
  })
  .superRefine((v, ctx) => {
    if (!v.isFree && !v.price) ctx.addIssue({ code: 'custom', path: ['price'], message: 'Enter the price, or mark the course as free' });
    if (v.instructorBio && !v.instructorName) ctx.addIssue({ code: 'custom', path: ['instructorName'], message: 'Add the instructor’s name' });
  });

export type CourseFormValues = z.infer<typeof courseFormSchema>;

export const emptyCourseForm = (): CourseFormValues => ({
  title: '',
  slug: '',
  shortDescription: '',
  description: '',
  highlights: [],
  category: '',
  level: 'beginner',
  language: 'en',
  instructorName: '',
  instructorBio: '',
  isFree: false,
  price: undefined,
  certificateEnabled: true,
  isFeatured: false,
  thumbnailFileId: null,
});

export function toCourseForm(c: CourseDetail): CourseFormValues {
  return {
    title: c.title?.en ?? '',
    slug: c.slug,
    shortDescription: c.shortDescription?.en ?? '',
    description: c.description?.en ?? '',
    highlights: c.highlights.map((h) => ({ value: h.en })),
    category: c.category,
    level: (COURSE_LEVELS as readonly string[]).includes(c.level) ? (c.level as CourseFormValues['level']) : 'beginner',
    language: (COURSE_LANGUAGES as readonly string[]).includes(c.language) ? (c.language as CourseFormValues['language']) : 'en',
    instructorName: c.instructor?.name ?? '',
    instructorBio: c.instructor?.bio ?? '',
    isFree: c.price === 0,
    price: c.price || undefined,
    certificateEnabled: c.certificateEnabled,
    isFeatured: c.isFeatured,
    thumbnailFileId: c.thumbnailFileId,
  };
}

const en = (value: string) => (value.trim() ? { en: value.trim() } : undefined);

/** API body; empty optional text is left out. The thumbnail is only sent when it changed. */
export function toCoursePayload(v: CourseFormValues, initial?: CourseDetail) {
  const body: Record<string, unknown> = {
    title: { en: v.title.trim() },
    ...(v.slug ? { slug: v.slug } : {}),
    ...(en(v.shortDescription) ? { shortDescription: en(v.shortDescription) } : {}),
    ...(en(v.description) ? { description: en(v.description) } : {}),
    highlights: v.highlights.map((h) => ({ en: h.value.trim() })),
    category: v.category.trim(),
    level: v.level,
    language: v.language,
    price: v.isFree ? 0 : (v.price ?? 0),
    certificateEnabled: v.certificateEnabled,
    isFeatured: v.isFeatured,
  };
  if (v.instructorName.trim()) {
    body.instructor = { name: v.instructorName.trim(), ...(v.instructorBio.trim() ? { bio: v.instructorBio.trim() } : {}) };
  }
  if (v.thumbnailFileId !== (initial?.thumbnailFileId ?? null)) body.thumbnailFileId = v.thumbnailFileId;
  return body;
}

export const formatDuration = (sec: number) => {
  if (!sec) return '—';
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
};
