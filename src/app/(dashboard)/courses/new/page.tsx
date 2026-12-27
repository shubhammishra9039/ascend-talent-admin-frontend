import type { Metadata } from 'next';
import { NewCourse } from '@/features/courses/components/course-editor';

export const metadata: Metadata = { title: 'New course' };

export default function NewCoursePage() {
  return <NewCourse />;
}
