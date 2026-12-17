'use client';

import { Link2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { Can } from '@/components/common/can';
import { CopyButton } from '@/components/common/copy-button';
import { StatusBadge } from '@/components/common/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { PAYMENT_PLANS, type PaymentPlan } from '@/config/constants';
import { label, PAYMENT_PLAN_LABELS } from '@/config/labels';
import type { AdmissionDetail } from '@/features/admissions/types';
import { formatDate, formatINR } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCreatePaymentLink, usePayments } from '../hooks';
import type { Payment } from '../types';

/** Payments of one application, plus "Create payment link" once it is approved. */
export function AdmissionPaymentsCard({ admission: a }: { admission: AdmissionDetail }) {
  const payments = usePayments({ page: 1, limit: 10, referenceId: a.id });
  const [open, setOpen] = useState(false);
  const canLink = (a.status === 'approved' || a.status === 'enrolled') && a.paymentStatus !== 'paid';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Payments</CardTitle>
        {canLink && (
          <Can permission="payment:manage">
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
              <Link2 /> Payment link
            </Button>
          </Can>
        )}
      </CardHeader>
      <CardContent className="text-sm">
        {payments.isLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : payments.data?.items.length ? (
          <ul className="divide-y">
            {payments.data.items.map((p) => (
              <li key={p.id}>
                <Link href={`/payments/${p.id}`} className="hover:bg-muted/60 -mx-2 flex items-center justify-between gap-2 rounded-md px-2 py-2">
                  <div className="min-w-0">
                    <p className="tabular font-medium">{formatINR(p.amount)}</p>
                    <p className="text-muted-foreground tabular text-xs">
                      {p.paymentNo} · {formatDate(p.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">{canLink ? 'No payments yet.' : 'Fee payment opens once the application is approved.'}</p>
        )}
      </CardContent>
      <PaymentLinkDialog open={open} onOpenChange={setOpen} admission={a} />
    </Card>
  );
}

function PaymentLinkDialog({ open, onOpenChange, admission: a }: { open: boolean; onOpenChange: (open: boolean) => void; admission: AdmissionDetail }) {
  const create = useCreatePaymentLink();
  const [plan, setPlan] = useState<PaymentPlan>('installment');
  const [created, setCreated] = useState<Payment | null>(null);

  const close = (next: boolean) => {
    if (create.isPending) return;
    onOpenChange(next);
    if (!next) {
      setCreated(null);
      create.reset();
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{created ? 'Payment link created' : 'Create a payment link'}</DialogTitle>
          <DialogDescription>
            {created
              ? 'Send this link to the student (it is also visible in their app). It expires if unpaid.'
              : 'The amount is calculated by the server from the fee fixed at submission and what is already paid.'}
          </DialogDescription>
        </DialogHeader>
        {created ? (
          <div className="space-y-3">
            <p className="text-sm">
              <span className="tabular font-medium">{formatINR(created.amount)}</span>
              <span className="text-muted-foreground"> · {created.paymentNo}</span>
              {created.expiresAt && <span className="text-muted-foreground"> · expires {formatDate(created.expiresAt)}</span>}
            </p>
            {created.linkUrl ? (
              <div className="flex items-center gap-1">
                <Input readOnly value={created.linkUrl} onFocus={(e) => e.currentTarget.select()} aria-label="Payment link" />
                <CopyButton value={created.linkUrl} label="Copy payment link" />
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">The gateway did not return a link URL.</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Plan">
            {PAYMENT_PLANS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={plan === p}
                onClick={() => setPlan(p)}
                className={cn(
                  'rounded-md border px-3 py-2 text-left text-sm transition-colors',
                  plan === p ? 'border-primary bg-primary/5 ring-primary ring-1' : 'hover:bg-muted/50',
                )}
              >
                <p className="font-medium">{label(PAYMENT_PLAN_LABELS, p)}</p>
                {a.feeSnapshot && (
                  <p className="text-muted-foreground text-xs">
                    {p === 'installment' ? `First: ${formatINR(a.feeSnapshot.firstInstallment)}` : `Total: ${formatINR(a.feeSnapshot.payable)}`}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}
        <DialogFooter>
          {created ? (
            <Button onClick={() => close(false)}>Done</Button>
          ) : (
            <>
              <Button variant="outline" disabled={create.isPending} onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                disabled={create.isPending}
                onClick={() =>
                  create.mutate(
                    { admissionId: a.id, plan },
                    {
                      onSuccess: (payment) => {
                        setCreated(payment);
                        toast.success('Payment link created');
                      },
                      onError: (e) => toast.error(errorText(e)),
                    },
                  )
                }
              >
                {create.isPending && <Loader2 className="animate-spin" />}
                Create link
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
