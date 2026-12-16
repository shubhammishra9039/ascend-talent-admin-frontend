'use client';

import { Loader2 } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { setSessionExpiredHandler } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';
import { useSignOut } from '../hooks';
import { bootstrapSession, onLogoutBroadcast } from '../session';

/**
 * Protects the dashboard area. The refresh cookie belongs to the API's domain, so this check
 * runs in the browser (Next.js middleware cannot see it).
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((s) => s.status);
  const router = useRouter();
  const pathname = usePathname();
  const signOut = useSignOut();

  useEffect(() => {
    void bootstrapSession();
  }, []);

  useEffect(() => {
    if (status === 'guest') router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);

  useEffect(() => {
    setSessionExpiredHandler(() => void signOut({ callApi: false, reason: 'expired' }));
    const stop = onLogoutBroadcast(() => void signOut({ callApi: false, broadcast: false }));
    return () => {
      setSessionExpiredHandler(() => {});
      stop();
    };
  }, [signOut]);

  if (status !== 'authenticated') {
    return (
      <div className="flex min-h-svh items-center justify-center" aria-busy>
        <Loader2 className="text-primary size-8 animate-spin" />
      </div>
    );
  }
  return <>{children}</>;
}
