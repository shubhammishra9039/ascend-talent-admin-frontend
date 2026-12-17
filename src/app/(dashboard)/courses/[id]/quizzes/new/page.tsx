import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { QuizBuilderView } from '@/features/courses/components/quiz-builder';

export const metadata: Metadata = { title: 'New quiz' };

const OBJECT_ID = /^[a-f\d]{24}$/i;

export default async function NewQuizPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lessonId?: string }>;
}) {
  const [{ id }, { lessonId }] = await Promise.all([params, searchParams]);
  if (!OBJECT_ID.test(id)) notFound();
  return <QuizBuilderView courseId={id} quizId={null} lessonId={lessonId && OBJECT_ID.test(lessonId) ? lessonId : null} />;
}
