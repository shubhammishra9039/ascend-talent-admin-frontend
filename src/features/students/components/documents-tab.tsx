'use client';

import { Check, Eye, FileText, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Can } from '@/components/common/can';
import { ReasonDialog } from '@/components/common/reason-dialog';
import { StatusBadge } from '@/components/common/status-badge';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ApiError } from '@/lib/api/errors';
import { DOCUMENT_TYPE_LABELS, label as labelOf } from '@/config/labels';
import { formatDate } from '@/lib/format';
import { useReviewDocument } from '../hooks';
import type { StudentDocument } from '../types';
import { DocumentPreviewDialog } from './document-preview-dialog';

export function DocumentsTab({ studentId, documents }: { studentId: string; documents: StudentDocument[] }) {
  const review = useReviewDocument(studentId);
  const [preview, setPreview] = useState<StudentDocument | null>(null);
  const [rejecting, setRejecting] = useState<StudentDocument | null>(null);

  const label = (d: StudentDocument) => (d.type === 'other' && d.title) || labelOf(DOCUMENT_TYPE_LABELS, d.type);
  const onError = (error: Error) =>
    toast.error(
      error instanceof ApiError && error.code === 'DOCUMENT_ALREADY_REVIEWED'
        ? 'Another admin already reviewed this document. The list has been refreshed.'
        : error.message,
    );

  const verify = (doc: StudentDocument) =>
    review.mutate(
      { documentId: doc.id, decision: 'verify' },
      {
        onSuccess: () => {
          toast.success(`${label(doc)} verified`);
          setPreview(null);
        },
        onError,
      },
    );

  if (!documents.length) {
    return (
      <Card className="py-0">
        <EmptyState
          icon={FileText}
          title="No documents uploaded"
          description="The student hasn't uploaded any documents yet."
        />
      </Card>
    );
  }

  // Pending first, so the work to do is on top.
  const sorted = [...documents].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));
  const reviewing = (doc: StudentDocument) => review.isPending && review.variables?.documentId === doc.id;

  const reviewButtons = (doc: StudentDocument) =>
    doc.status === 'pending' ? (
      <Can permission="student:verify_document">
        <Button variant="outline" size="sm" disabled={review.isPending} onClick={() => setRejecting(doc)}>
          <X /> Reject
        </Button>
        <Button size="sm" disabled={review.isPending} onClick={() => verify(doc)}>
          {reviewing(doc) ? <Loader2 className="animate-spin" /> : <Check />} Verify
        </Button>
      </Can>
    ) : null;

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        {sorted.map((doc) => (
          <li key={doc.id}>
            <Card className="h-full py-0">
              <CardContent className="flex h-full flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="bg-secondary text-secondary-foreground flex size-10 shrink-0 items-center justify-center rounded-lg">
                      <FileText className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{label(doc)}</p>
                      <p className="text-muted-foreground text-xs">Uploaded {formatDate(doc.uploadedAt)}</p>
                    </div>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>
                {doc.status === 'rejected' && doc.rejectionReason && (
                  <p className="bg-destructive/5 text-destructive rounded-md px-3 py-2 text-sm">
                    Reason: {doc.rejectionReason}
                  </p>
                )}
                {doc.reviewedAt && (
                  <p className="text-muted-foreground text-xs">Reviewed {formatDate(doc.reviewedAt)}</p>
                )}
                <div className="mt-auto flex flex-wrap justify-end gap-2 border-t pt-4">
                  <Button variant="ghost" size="sm" onClick={() => setPreview(doc)}>
                    <Eye /> Preview
                  </Button>
                  {reviewButtons(doc)}
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      <DocumentPreviewDialog
        open={Boolean(preview)}
        onOpenChange={(open) => !open && setPreview(null)}
        fileId={preview?.fileId ?? null}
        title={preview ? label(preview) : ''}
        actions={preview ? reviewButtons(preview) : null}
      />

      <ReasonDialog
        open={Boolean(rejecting)}
        onOpenChange={(open) => !open && setRejecting(null)}
        title={`Reject ${rejecting ? label(rejecting) : 'document'}?`}
        description="The student sees this reason in the app and is asked to upload the document again."
        confirmLabel="Reject"
        pending={review.isPending}
        onSubmit={(reason) => {
          if (!rejecting) return;
          const doc = rejecting;
          review.mutate(
            { documentId: doc.id, decision: 'reject', reason },
            {
              onSuccess: () => {
                toast.success(`${label(doc)} rejected`);
                setRejecting(null);
                setPreview(null);
              },
              onError,
            },
          );
        }}
      />
    </>
  );
}
