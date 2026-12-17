import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PaymentDetailView } from '@/features/payments/components/payment-detail';

export const metadata: Metadata = { title: 'Payment' };

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  return <PaymentDetailView id={id} />;
}
