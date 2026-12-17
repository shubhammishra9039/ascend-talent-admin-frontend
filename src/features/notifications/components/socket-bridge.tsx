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
    // Admin-room events. They carry ids only; the lists and the open detail refetch.
    socket.on('admission:submitted', (e: { applicationNo: string }) => {
      void qc.invalidateQueries({ queryKey: qk.admissions.lists });
      toast.info(`New application ${e.applicationNo}`);
    });
    socket.on('admission:updated', (e: { id: string }) => {
      void qc.invalidateQueries({ queryKey: qk.admissions.lists });
      void qc.invalidateQueries({ queryKey: qk.admissions.detail(e.id) });
    });
    socket.on('payment:offline_submitted', (e: { paymentNo: string }) => {
      void qc.invalidateQueries({ queryKey: qk.payments.lists });
      toast.info(`Offline payment proof ${e.paymentNo} to verify`);
    });
    socket.on('payment:updated', (e: { id: string }) => {
      void qc.invalidateQueries({ queryKey: qk.payments.lists });
      void qc.invalidateQueries({ queryKey: qk.payments.detail(e.id) });
      // A settled payment changes the application's payment status (and may enrol the student).
      void qc.invalidateQueries({ queryKey: qk.admissions.all });
    });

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
