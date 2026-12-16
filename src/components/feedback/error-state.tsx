'use client';

import { AlertTriangle, Lock, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ApiError, toApiError } from '@/lib/api/errors';
import { cn } from '@/lib/utils';

/** Handles the three cases differently: not found, no access, and everything else (with Retry). */
export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const apiError = error instanceof ApiError ? error : toApiError(error);

  const variant =
    apiError.status === 404
      ? { icon: SearchX, title: 'Not found', description: 'This page or record does not exist, or it was removed.', retry: false }
      : apiError.status === 403
        ? { icon: Lock, title: 'No access', description: "You don't have permission to see this.", retry: false }
        : {
            icon: AlertTriangle,
            title: apiError.isNetworkError ? 'You seem to be offline' : 'Something went wrong',
            description: apiError.message,
            retry: true,
          };
  const Icon = variant.icon;

  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center gap-3 px-6 py-14 text-center', className)}>
      <div className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-full">
        <Icon className="size-6" aria-hidden />
      </div>
      <div className="space-y-1">
        <p className="font-medium">{variant.title}</p>
        <p className="text-muted-foreground max-w-md text-sm">{variant.description}</p>
        {apiError.requestId && (
          <p className="text-muted-foreground text-xs">
            Reference: <code>{apiError.requestId}</code>
          </p>
        )}
      </div>
      {variant.retry && onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
