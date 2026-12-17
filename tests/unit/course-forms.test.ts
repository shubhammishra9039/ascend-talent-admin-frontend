import { courseFormSchema, emptyCourseForm, formatDuration, toCoursePayload } from '@/features/courses/form';
import { newQuestion, quizFormSchema, emptyQuizForm, toQuizPayload } from '@/features/courses/quiz-form';

describe('course form', () => {
  it('needs a price unless the course is free', () => {
    const base = { ...emptyCourseForm(), title: 'React', category: 'Web' };
    expect(courseFormSchema.safeParse(base).success).toBe(false);
    expect(courseFormSchema.safeParse({ ...base, isFree: true }).success).toBe(true);
    expect(courseFormSchema.safeParse({ ...base, price: 49_900 }).success).toBe(true);
  });

  it('sends price 0 for a free course and leaves out empty optional fields', () => {
    const body = toCoursePayload({ ...emptyCourseForm(), title: ' React ', category: 'Web', isFree: true, price: 49_900 });
    expect(body).toMatchObject({ title: { en: 'React' }, price: 0, category: 'Web' });
    expect(body).not.toHaveProperty('instructor');
    expect(body).not.toHaveProperty('thumbnailFileId');
    expect(body).not.toHaveProperty('slug');
  });

  it('formats durations', () => {
    expect(formatDuration(0)).toBe('—');
    expect(formatDuration(1500)).toBe('25 min');
    expect(formatDuration(5400)).toBe('1 h 30 min');
  });
});

describe('quiz form', () => {
  const quiz = (questions: ReturnType<typeof newQuestion>[]) => ({ ...emptyQuizForm(null), title: 'Quiz 1', questions });

  it('requires exactly one correct option for a single-answer question', () => {
    const q = { ...newQuestion('single'), text: 'Q', options: [{ text: 'A', isCorrect: true }, { text: 'B', isCorrect: true }] };
    expect(quizFormSchema.safeParse(quiz([q])).success).toBe(false);
    q.options[1]!.isCorrect = false;
    expect(quizFormSchema.safeParse(quiz([q])).success).toBe(true);
  });

  it('allows several correct options for a multiple-answer question', () => {
    const q = { ...newQuestion('multiple'), text: 'Q', options: [{ text: 'A', isCorrect: true }, { text: 'B', isCorrect: true }] };
    expect(quizFormSchema.safeParse(quiz([q])).success).toBe(true);
  });

  it('keeps question and option ids and converts minutes to seconds', () => {
    const q = { ...newQuestion('true_false'), id: 'q1', text: 'Sky is blue', options: [{ id: 'o1', text: 'True', isCorrect: true }, { id: 'o2', text: 'False', isCorrect: false }] };
    const body = toQuizPayload({ ...quiz([q]), timeLimitMin: 10 });
    expect(body.timeLimitSec).toBe(600);
    expect(body.maxAttempts).toBe(0);
    expect(body.questions[0]).toMatchObject({ id: 'q1', options: [{ id: 'o1', isCorrect: true }, { id: 'o2', isCorrect: false }] });
    expect(body.questions[0]).not.toHaveProperty('explanation');
  });
});
