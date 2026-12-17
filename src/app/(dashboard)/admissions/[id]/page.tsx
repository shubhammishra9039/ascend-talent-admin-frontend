import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { AdmissionDetailView } from '@/features/admissions/components/admission-detail';

export const metadata: Metadata = { title: 'Application' };

export default async function AdmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  return (
    <Suspense>
      <AdmissionDetailView id={id} />
    </Suspense>
  );
}
