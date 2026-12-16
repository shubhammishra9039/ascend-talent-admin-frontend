'use client';

import { Download, ExternalLink, FileWarning } from 'lucide-react';
import { ErrorState } from '@/components/feedback/error-state';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useFileUrl } from '@/features/files/api';

/** Shows a private student file through a short-lived signed URL. Review buttons are passed in as `actions`. */
export function DocumentPreviewDialog({
  fileId,
  title,
  open,
  onOpenChange,
  actions,
}: {
  fileId: string | null;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions?: React.ReactNode;
}) {
  const file = useFileUrl(open ? fileId : null);
  const mime = file.data?.file.mimeType ?? '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92svh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="truncate">{file.data?.file.fileName ?? '\u00a0'}</DialogDescription>
        </DialogHeader>
        <div className="bg-muted/50 flex min-h-[320px] flex-1 items-center justify-center overflow-auto rounded-md border">
          {file.isLoading ? (
            <Skeleton className="h-[60svh] w-full" />
          ) : file.isError ? (
            <ErrorState error={file.error} onRetry={() => void file.refetch()} />
          ) : mime.startsWith('image/') ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL; not suitable for next/image caching
            <img src={file.data!.url} alt={title} className="max-h-[65svh] w-auto object-contain" />
          ) : mime === 'application/pdf' ? (
            <iframe src={file.data!.url} title={title} className="h-[65svh] w-full" />
          ) : (
            <div className="text-muted-foreground flex flex-col items-center gap-2 p-8 text-sm">
              <FileWarning className="size-8" />
              This file type can&apos;t be previewed. Download it to view.
            </div>
          )}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {file.data ? (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <a href={file.data.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink /> Open in new tab
                </a>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href={file.data.url} download={file.data.file.fileName} rel="noopener noreferrer">
                  <Download /> Download
                </a>
              </Button>
            </div>
          ) : (
            <span />
          )}
          {actions && <div className="flex gap-2">{actions}</div>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
