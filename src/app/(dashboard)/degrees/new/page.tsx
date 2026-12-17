import type { Metadata } from 'next';
import { NewCatalogItem } from '@/features/catalog/components/catalog-editor';

export const metadata: Metadata = { title: 'New degree' };

export default function NewDegreePage() {
  return <NewCatalogItem kind="degree" />;
}
