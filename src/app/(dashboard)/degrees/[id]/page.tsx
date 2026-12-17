import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EditCatalogItem } from '@/features/catalog/components/catalog-editor';

export const metadata: Metadata = { title: 'Degree' };

export default async function DegreePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  return <EditCatalogItem kind="degree" id={id} />;
}
