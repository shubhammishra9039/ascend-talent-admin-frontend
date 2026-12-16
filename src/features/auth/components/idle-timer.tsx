'use client';

import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { env } from '@/lib/env';
import { useSignOut } from '../hooks';

const WARNING_MS = 60_000;
const EVENTS = ['mousemove', 'keydown', 'pointerdown', 'scroll', 'visibilitychange'] as const;

/** Signs the admin out after a period without activity, with a one-minute warning first. */
export function IdleTimer() {
  const signOut = useSignOut();
  const [warning, setWarning] = useState(false);
  const lastActivity = useRef(0);

  useEffect(() => {
    lastActivity.current = Date.now();
    const mark = () => {
      lastActivity.current = Date.now();
    };
    EVENTS.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const id = window.setInterval(() => {
      const idle = Date.now() - lastActivity.current;
      if (idle >= env.idleTimeoutMs) {
        window.clearInterval(id);
        void signOut({ reason: 'idle' });
      } else {
        setWarning(idle >= env.idleTimeoutMs - WARNING_MS);
      }
    }, 5_000);
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, mark));
      window.clearInterval(id);
    };
  }, [signOut]);

  return (
    <ConfirmDialog
      open={warning}
      onOpenChange={() => {
        lastActivity.current = Date.now();
        setWarning(false);
      }}
      title="Are you still there?"
      description="You'll be signed out in about a minute because of inactivity."
      confirmLabel="Stay signed in"
      onConfirm={() => {
        lastActivity.current = Date.now();
        setWarning(false);
      }}
    />
  );
}
