import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EditCatalogItem } from '@/features/catalog/components/catalog-editor';

export const metadata: Metadata = { title: 'Program' };

export default async function ProgramPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  return <EditCatalogItem kind="program" id={id} />;
}
