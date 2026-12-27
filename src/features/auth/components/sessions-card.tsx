'use client';

import { Laptop, LogOut, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState } from '@/components/feedback/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import { authApi } from '../api';
import { useEndSession, useSessions, useSignOut } from '../hooks';

export function SessionsCard() {
  const sessions = useSessions();
  const endSession = useEndSession();
  const signOut = useSignOut();
  // This device first; the rest keep the backend's order.
  const list = sessions.data?.toSorted((a, b) => Number(b.current) - Number(a.current));
  const [confirmAll, setConfirmAll] = useState(false);
  const [allPending, setAllPending] = useState(false);

  const logoutAll = async () => {
    setAllPending(true);
    try {
      await authApi.logoutAll();
      await signOut({ callApi: false });
    } catch (e) {
      toast.error((e as Error).message);
      setAllPending(false);
    }
  };

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-1 border-b px-5 py-4 sm:px-6 [.border-b]:pb-4">
        <CardTitle className="text-base leading-6">Signed-in devices</CardTitle>
        <CardDescription>End any session you don&apos;t recognise.</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {sessions.isLoading ? (
          <div className="space-y-3 p-5 sm:px-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : sessions.isError ? (
          <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
        ) : (
          <ul className="divide-y">
            {list?.map((s) => {
              const Icon = s.device.platform === 'web' ? Laptop : Smartphone;
              return (
                <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-lg',
                        s.current ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                    </div>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                        {s.device.deviceName ?? (s.device.platform === 'web' ? 'Web browser' : 'Device')}
                        {s.current && <Badge variant="secondary">This device</Badge>}
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {[s.ip, `active ${formatRelative(s.lastUsedAt)}`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  {!s.current && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={endSession.isPending}
                      onClick={() =>
                        endSession.mutate(s.id, {
                          onSuccess: () => toast.success('Session ended'),
                          onError: (e) => toast.error(errorText(e)),
                        })
                      }
                    >
                      Sign out
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
      <CardFooter className="border-t px-5 py-4 sm:px-6 [.border-t]:pt-4">
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => setConfirmAll(true)}
        >
          <LogOut /> Sign out everywhere
        </Button>
      </CardFooter>
      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title="Sign out of all devices?"
        description="Every session, including this one, will end. You'll need to sign in again."
        confirmLabel="Sign out everywhere"
        destructive
        pending={allPending}
        onConfirm={() => void logoutAll()}
      />
    </Card>
  );
}
