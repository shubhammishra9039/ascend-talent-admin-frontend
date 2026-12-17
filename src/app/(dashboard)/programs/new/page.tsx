import type { Metadata } from 'next';
import { NewCatalogItem } from '@/features/catalog/components/catalog-editor';

export const metadata: Metadata = { title: 'New program' };

export default function NewProgramPage() {
  return <NewCatalogItem kind="program" />;
}
