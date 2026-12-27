import { z } from 'zod';
import { ASSESSMENT_TYPES, QUESTION_TYPES } from '@/config/constants';
import type { Assessment } from './types';

/** Mirrors backend/src/modules/assessments/assessments.validation.ts. */
const optionSchema = z.object({ id: z.string().optional(), text: z.string().trim().min(1, 'Write the option').max(500), isCorrect: z.boolean() });

const questionSchema = z
  .object({
    id: z.string().optional(),
    type: z.enum(QUESTION_TYPES),
    text: z.string().trim().min(1, 'Write the question').max(2000),
    options: z.array(optionSchema).min(2, 'At least 2 options').max(8, 'At most 8 options'),
    marks: z.number({ error: 'Enter marks' }).min(0).max(100),
    explanation: z.string().trim().max(2000),
  })
  .superRefine((q, ctx) => {
    const correct = q.options.filter((o) => o.isCorrect).length;
    if (q.type === 'true_false' && q.options.length !== 2) ctx.addIssue({ code: 'custom', path: ['options'], message: 'A true / false question has exactly 2 options' });
    if (q.type === 'multiple' ? correct < 1 : correct !== 1) {
      ctx.addIssue({ code: 'custom', path: ['options'], message: q.type === 'multiple' ? 'Mark at least one correct option' : 'Mark exactly one correct option' });
    }
  });

export const quizFormSchema = z.object({
  title: z.string().trim().min(1, 'This field is required').max(200),
  instructions: z.string().trim().max(2000),
  type: z.enum(ASSESSMENT_TYPES),
  lessonId: z.string().nullable(),
  timeLimitMin: z.number().int().min(0).max(360).optional(),
  passPercent: z.number({ error: 'Enter the pass mark' }).int().min(0).max(100),
  maxAttempts: z.number().int().min(0).max(100).optional(),
  shuffleQuestions: z.boolean(),
  questions: z.array(questionSchema).max(200),
});

export type QuizFormValues = z.infer<typeof quizFormSchema>;
export type QuestionValues = QuizFormValues['questions'][number];

export const newQuestion = (type: QuestionValues['type'] = 'single'): QuestionValues => ({
  type,
  text: '',
  marks: 1,
  explanation: '',
  options:
    type === 'true_false'
      ? [
          { text: 'True', isCorrect: true },
          { text: 'False', isCorrect: false },
        ]
      : [
          { text: '', isCorrect: true },
          { text: '', isCorrect: false },
        ],
});

export const emptyQuizForm = (lessonId: string | null): QuizFormValues => ({
  title: '',
  instructions: '',
  type: 'quiz',
  lessonId,
  timeLimitMin: undefined,
  passPercent: 60,
  maxAttempts: undefined,
  shuffleQuestions: false,
  questions: [newQuestion()],
});

export function toQuizForm(a: Assessment): QuizFormValues {
  return {
    title: a.title,
    instructions: a.instructions ?? '',
    type: a.type,
    lessonId: a.lessonId,
    timeLimitMin: a.timeLimitSec ? Math.round(a.timeLimitSec / 60) : undefined,
    passPercent: a.passPercent,
    maxAttempts: a.maxAttempts || undefined,
    shuffleQuestions: a.shuffleQuestions,
    questions: a.questions.map((q) => ({
      id: q.id,
      type: q.type,
      text: q.text,
      marks: q.marks,
      explanation: q.explanation ?? '',
      options: q.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect })),
    })),
  };
}

/** Question and option ids are kept so students' past attempts still match their answers. */
export function toQuizPayload(v: QuizFormValues, initial?: Assessment) {
  return {
    title: v.title.trim(),
    ...(v.instructions.trim() ? { instructions: v.instructions.trim() } : {}),
    type: v.type,
    ...(!initial || v.lessonId !== initial.lessonId ? { lessonId: v.lessonId } : {}),
    timeLimitSec: (v.timeLimitMin ?? 0) * 60,
    passPercent: v.passPercent,
    maxAttempts: v.maxAttempts ?? 0,
    shuffleQuestions: v.shuffleQuestions,
    questions: v.questions.map((q) => ({
      ...(q.id ? { id: q.id } : {}),
      type: q.type,
      text: q.text.trim(),
      marks: q.marks,
      ...(q.explanation.trim() ? { explanation: q.explanation.trim() } : {}),
      options: q.options.map((o) => ({ ...(o.id ? { id: o.id } : {}), text: o.text.trim(), isCorrect: o.isCorrect })),
    })),
  };
}
