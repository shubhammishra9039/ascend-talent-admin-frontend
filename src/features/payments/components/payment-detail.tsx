'use client';

import { ArrowLeft, CheckCircle2, Eye, FileText, Loader2, ReceiptText, Undo2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Can } from '@/components/common/can';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { CopyButton } from '@/components/common/copy-button';
import { ReasonDialog } from '@/components/common/reason-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { EmptyState } from '@/components/feedback/empty-state';
import { ErrorState } from '@/components/feedback/error-state';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  label,
  OFFLINE_MODE_LABELS,
  PAYMENT_CHANNEL_LABELS,
  PAYMENT_PLAN_LABELS,
  PAYMENT_PURPOSE_LABELS,
  TRANSACTION_TYPE_LABELS,
} from '@/config/labels';
import { DocumentPreviewDialog } from '@/features/students/components/document-preview-dialog';
import { StudentContactCard } from '@/features/students/components/student-contact-card';
import { ApiError, errorText } from '@/lib/api/errors';
import { formatDate, formatDateTime, formatINR, humanize } from '@/lib/format';
import { usePayment, useReceipt, useRefund, useReviewOffline } from '../hooks';
import type { PaymentDetail } from '../types';
import { RefundDialog } from './refund-dialog';

type Dialog = 'approve' | 'reject' | 'refund' | 'proof' | null;

export function PaymentDetailView({ id }: { id: string }) {
  const query = usePayment(id);
  const review = useReviewOffline(id);
  const refund = useRefund(id);
  const receipt = useReceipt();
  const [dialog, setDialog] = useState<Dialog>(null);

  if (query.isLoading) {
    return (
      <div className="space-y-6" aria-busy>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }
  if (query.isError || !query.data) {
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    );
  }

  const p = query.data;
  const refundable = p.amount - p.refundedAmount;
  const canReview = p.channel === 'offline' && p.status === 'pending';
  const canRefund = (p.status === 'paid' || p.status === 'partially_refunded') && refundable > 0;
  const onError = (e: Error) =>
    toast.error(
      e instanceof ApiError && e.code === 'INVALID_PAYMENT_STATE'
        ? `${e.message}. The page has been refreshed.`
        : e.message,
    );

  const doReview = (approve: boolean, note?: string) =>
    review.mutate(
      { approve, note },
      {
        onSuccess: () => {
          toast.success(
            approve
              ? 'Payment approved — receipt and notification sent'
              : 'Payment proof rejected — the student has been notified',
          );
          setDialog(null);
        },
        onError,
      },
    );

  const openReceipt = () => {
    // Open the tab now (inside the click) so the browser doesn't block it, then point it at the signed URL.
    const tab = window.open('about:blank', '_blank');
    receipt.mutate(p.id, {
      onSuccess: ({ url }) => {
        if (tab) tab.location.href = url;
        else window.location.href = url;
      },
      onError: (e) => {
        tab?.close();
        toast.error(errorText(e));
      },
    });
  };

  return (
    <>
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link href="/payments">
          <ArrowLeft /> All payments
        </Link>
      </Button>

      <Card className="gap-0 overflow-hidden py-0">
        <CardContent className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="tabular text-base font-medium">{p.paymentNo}</h1>
              <StatusBadge status={p.status} />
            </div>
            <p className="tabular mt-2 text-3xl font-semibold tracking-tight">
              {formatINR(p.amount)}
              {p.refundedAmount > 0 && (
                <span className="text-muted-foreground ml-2 text-sm font-normal">
                  {formatINR(p.refundedAmount)} refunded
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            {p.receipt && (
              <Button variant="outline" disabled={receipt.isPending} onClick={openReceipt}>
                {receipt.isPending ? <Loader2 className="animate-spin" /> : <FileText />} Receipt {p.receipt.number}
              </Button>
            )}
            <Can permission="payment:manage">
              {canReview && (
                <>
                  <Button
                    variant="outline"
                    className="text-destructive hover:text-destructive"
                    disabled={review.isPending}
                    onClick={() => setDialog('reject')}
                  >
                    <XCircle /> Reject proof
                  </Button>
                  <Button disabled={review.isPending} onClick={() => setDialog('approve')}>
                    <CheckCircle2 /> Approve payment
                  </Button>
                </>
              )}
            </Can>
            <Can permission="payment:refund">
              {canRefund && (
                <Button variant="outline" disabled={refund.isPending} onClick={() => setDialog('refund')}>
                  <Undo2 /> Refund
                </Button>
              )}
            </Can>
          </div>
        </CardContent>
        <dl className="bg-muted/40 grid grid-cols-2 gap-x-6 gap-y-5 border-t p-5 sm:px-6 lg:grid-cols-4">
          <Summary label="Purpose">{label(PAYMENT_PURPOSE_LABELS, p.purpose)}</Summary>
          <Summary label="Channel">{label(PAYMENT_CHANNEL_LABELS, p.channel)}</Summary>
          <Summary label="Created">{formatDateTime(p.createdAt)}</Summary>
          <Summary label="Paid on">{p.paidAt ? formatDateTime(p.paidAt) : 'Not paid yet'}</Summary>
        </dl>
      </Card>

      {p.failureReason && (
        <Alert variant="destructive">
          <XCircle />
          <AlertTitle>{p.status === 'cancelled' ? 'Closed' : 'Failed'}</AlertTitle>
          <AlertDescription>{p.failureReason}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          {p.offlineProof && <OfflineProofCard payment={p} onPreview={() => setDialog('proof')} />}
          <LedgerCard payment={p} />
        </div>
        <div className="space-y-4">
          <SummaryCard payment={p} />
          <StudentContactCard student={p.student} />
        </div>
      </div>

      <ConfirmDialog
        open={dialog === 'approve'}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Approve ${formatINR(p.amount)}?`}
        description="Only approve after the money is visible in the bank account. A receipt is issued and the student is notified; the application may move to enrolled."
        confirmLabel="Approve payment"
        pending={review.isPending}
        onConfirm={() => doReview(true)}
      />
      <ReasonDialog
        open={dialog === 'reject'}
        onOpenChange={(open) => !open && setDialog(null)}
        title="Reject this payment proof?"
        description="The student sees this reason and can submit a new proof."
        confirmLabel="Reject proof"
        pending={review.isPending}
        onSubmit={(reason) => doReview(false, reason)}
      />
      <RefundDialog
        open={dialog === 'refund'}
        onOpenChange={(open) => !open && setDialog(null)}
        refundable={refundable}
        manual={p.gateway === 'manual'}
        pending={refund.isPending}
        onSubmit={(values) =>
          refund.mutate(values, {
            onSuccess: () => {
              toast.success('Refund recorded — the student has been notified');
              setDialog(null);
            },
            onError,
          })
        }
      />
      <DocumentPreviewDialog
        fileId={p.offlineProof?.fileId ?? null}
        title="Payment proof"
        open={dialog === 'proof'}
        onOpenChange={(open) => !open && setDialog(null)}
      />
    </>
  );
}

function Summary({ label: text, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{text}</dt>
      <dd className="mt-1.5 text-sm font-medium">{children}</dd>
    </div>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground shrink-0">{k}</dt>
      <dd className="min-w-0 text-right font-medium break-words">{children}</dd>
    </div>
  );
}

function SummaryCard({ payment: p }: { payment: PaymentDetail }) {
  const ref =
    p.reference.model === 'Admission' ? (
      <Link href={`/admissions/${p.reference.id}`} className="hover:underline">
        {p.reference.label ?? 'Application'}
      </Link>
    ) : p.reference.model === 'Course' ? (
      <Link href={`/courses/${p.reference.id}`} className="hover:underline">
        {p.reference.label ?? 'Course'}
      </Link>
    ) : (
      (p.reference.label ?? '—')
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Details</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="space-y-2.5 text-sm">
          <Row k="For">{ref}</Row>
          {p.plan && <Row k="Plan">{label(PAYMENT_PLAN_LABELS, p.plan)}</Row>}
          <Row k="Gateway">{humanize(p.gateway)}</Row>
          {p.expiresAt && p.status === 'created' && <Row k="Expires">{formatDateTime(p.expiresAt)}</Row>}
          {p.receipt && <Row k="Receipt">{p.receipt.number}</Row>}
          {p.reviewNote && <Row k="Review note">{p.reviewNote}</Row>}
          {p.linkUrl && (
            <Row k="Payment link">
              <span className="inline-flex items-center gap-1">
                <a
                  href={p.linkUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-primary max-w-40 truncate hover:underline"
                >
                  Open
                </a>
                <CopyButton value={p.linkUrl} label="Copy payment link" />
              </span>
            </Row>
          )}
          {p.gatewayIntentId && (
            <Row k="Intent ID">
              <span className="inline-flex items-center gap-1 font-mono text-xs">
                <span className="max-w-36 truncate">{p.gatewayIntentId}</span>
                <CopyButton value={p.gatewayIntentId} label="Copy intent ID" />
              </span>
            </Row>
          )}
          {p.gatewaySessionId && (
            <Row k="Session ID">
              <span className="inline-flex items-center gap-1 font-mono text-xs">
                <span className="max-w-36 truncate">{p.gatewaySessionId}</span>
                <CopyButton value={p.gatewaySessionId} label="Copy session ID" />
              </span>
            </Row>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

function OfflineProofCard({ payment: p, onPreview }: { payment: PaymentDetail; onPreview: () => void }) {
  const proof = p.offlineProof!;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Offline payment proof</CardTitle>
        {proof.fileId && (
          <Button variant="outline" size="sm" onClick={onPreview}>
            <Eye /> View proof
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground text-xs">Mode</dt>
            <dd>{label(OFFLINE_MODE_LABELS, proof.mode)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">UTR / reference</dt>
            <dd className="flex items-center gap-1 font-mono">
              {proof.utr ?? '—'}
              {proof.utr && <CopyButton value={proof.utr} label="Copy UTR" />}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Paid on (as stated)</dt>
            <dd>{formatDate(proof.paidOn)}</dd>
          </div>
          {proof.note && (
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground text-xs">Student&apos;s note</dt>
              <dd>{proof.note}</dd>
            </div>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

function LedgerCard({ payment: p }: { payment: PaymentDetail }) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <CardHeader className="border-b px-5 py-4 [.border-b]:pb-4">
        <CardTitle className="text-base">Transactions</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        {p.transactions.length ? (
          <Table className="[&_th]:text-muted-foreground [&_:is(td,th):first-child]:pl-5 [&_:is(td,th):last-child]:pr-5 [&_td]:py-3 [&_th]:text-xs">
            <TableHeader className="bg-muted/60">
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead className="pr-6 text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {p.transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    {label(TRANSACTION_TYPE_LABELS, t.type)}
                    {t.note && (
                      <p className="text-muted-foreground max-w-48 truncate text-xs" title={t.note}>
                        {t.note}
                      </p>
                    )}
                  </TableCell>
                  <TableCell
                    className={`tabular pr-6 text-right font-medium ${t.type === 'refund' ? 'text-destructive' : ''}`}
                  >
                    {t.type === 'refund' ? '−' : ''}
                    {formatINR(t.amount)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={t.status} />
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 font-mono text-xs">
                      <span className="max-w-32 truncate" title={t.gatewayRef}>
                        {t.gatewayRef}
                      </span>
                      <CopyButton value={t.gatewayRef} label="Copy reference" />
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{formatDateTime(t.processedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState
            icon={ReceiptText}
            title="No transactions yet"
            description="Charges and refunds appear here once money moves."
            className="py-10"
          />
        )}
      </CardContent>
    </Card>
  );
}
