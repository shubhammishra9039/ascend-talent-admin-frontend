'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { refreshAccessToken } from '@/lib/api/client';
import { qk } from '@/lib/api/query-keys';
import { createSocket } from '@/lib/socket';
import { useAuthStore } from '@/stores/auth-store';
import type { Notification } from '../types';

/** Opens the real-time connection while signed in. Events only invalidate queries; REST stays the source of truth. */
export function SocketBridge() {
  const qc = useQueryClient();
  const signedIn = useAuthStore((s) => s.status === 'authenticated');

  useEffect(() => {
    if (!signedIn) return;
    const socket = createSocket(() => useAuthStore.getState().accessToken);

    socket.on('notification:new', (n: Notification) => {
      void qc.invalidateQueries({ queryKey: qk.notifications.all });
      toast.info(n.title.en, { description: n.body.en });
    });
    // Planned admin events (backend Phase 3+). Harmless until the server emits them.
    socket.on('admin:admission:new', () => void qc.invalidateQueries({ queryKey: ['admissions'] }));
    socket.on('admin:payment:offline', () => void qc.invalidateQueries({ queryKey: ['payments'] }));
    socket.on('document:status', () => void qc.invalidateQueries({ queryKey: qk.students.all }));

    // An expired access token is rejected at the handshake: refresh once, then reconnect with the new token.
    let retriedAuth = false;
    socket.on('connect', () => {
      retriedAuth = false;
    });
    socket.on('connect_error', (err) => {
      if (err.message !== 'UNAUTHORIZED' || retriedAuth) return;
      retriedAuth = true;
      refreshAccessToken()
        .then(() => socket.connect())
        .catch(() => {
          /* the next REST call will run the session-expired flow */
        });
    });

    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [signedIn, qc]);

  return null;
}
