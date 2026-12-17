'use client';

import { Laptop, LogOut, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorText } from '@/lib/api/errors';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { ErrorState } from '@/components/feedback/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelative } from '@/lib/format';
import { authApi } from '../api';
import { useEndSession, useSessions, useSignOut } from '../hooks';

export function SessionsCard() {
  const sessions = useSessions();
  const endSession = useEndSession();
  const signOut = useSignOut();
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
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="text-base">Signed-in devices</CardTitle>
          <CardDescription>End any session you don&apos;t recognise.</CardDescription>
        </div>
        <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setConfirmAll(true)}>
          <LogOut /> Sign out everywhere
        </Button>
      </CardHeader>
      <CardContent>
        {sessions.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : sessions.isError ? (
          <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />
        ) : (
          <ul className="divide-y">
            {sessions.data?.map((s) => {
              const Icon = s.device.platform === 'web' ? Laptop : Smartphone;
              return (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className="text-muted-foreground size-5 shrink-0" />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        {s.device.deviceName ?? (s.device.platform === 'web' ? 'Web browser' : 'Device')}
                        {s.current && <Badge variant="secondary">This device</Badge>}
                      </p>
                      <p className="text-muted-foreground truncate text-xs">
                        {[s.ip, `active ${formatRelative(s.lastUsedAt)}`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  {!s.current && (
                    <Button
                      variant="ghost"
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
