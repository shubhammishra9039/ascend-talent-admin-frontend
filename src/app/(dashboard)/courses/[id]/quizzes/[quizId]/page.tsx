import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { QuizBuilderView } from '@/features/courses/components/quiz-builder';

export const metadata: Metadata = { title: 'Quiz' };

const OBJECT_ID = /^[a-f\d]{24}$/i;

export default async function QuizPage({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  if (!OBJECT_ID.test(id) || !OBJECT_ID.test(quizId)) notFound();
  return <QuizBuilderView courseId={id} quizId={quizId} lessonId={null} />;
}
