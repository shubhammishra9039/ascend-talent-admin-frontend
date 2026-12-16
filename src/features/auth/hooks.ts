'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { qk } from '@/lib/api/query-keys';
import { useAuthStore } from '@/stores/auth-store';
import { authApi } from './api';
import { broadcastLogout, resetBootstrap } from './session';

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ accessToken, user }) => setSession(accessToken, user),
  });
}

/** Clears everything this tab knows about the admin. `callApi: false` when the session is already gone. */
export function useSignOut() {
  const qc = useQueryClient();
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);

  return useCallback(
    async ({ callApi = true, broadcast = true, reason }: { callApi?: boolean; broadcast?: boolean; reason?: string } = {}) => {
      if (callApi) {
        try {
          await authApi.logout();
        } catch {
          // Signing out locally still matters if the API call fails.
        }
      }
      clear();
      resetBootstrap();
      qc.clear();
      if (broadcast) broadcastLogout();
      router.replace(reason ? `/login?reason=${reason}` : '/login');
    },
    [clear, qc, router],
  );
}

export function useSessions() {
  return useQuery({ queryKey: qk.auth.sessions, queryFn: authApi.sessions });
}

export function useEndSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.endSession,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.auth.sessions }),
  });
}

export function useChangePassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.auth.sessions }),
  });
}

export function useForgotPassword() {
  return useMutation({ mutationFn: authApi.forgotPassword });
}

export function useResetPassword() {
  return useMutation({ mutationFn: authApi.resetPassword });
}
