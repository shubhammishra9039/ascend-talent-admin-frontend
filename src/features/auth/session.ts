import { refreshAccessToken } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import { useAuthStore } from '@/stores/auth-store';
import { authApi } from './api';

/**
 * Restores the session after a page load: refresh cookie → access token → /auth/me.
 * Module-level promise so React StrictMode's double effects (and several components asking at once)
 * trigger exactly one refresh.
 */
let bootstrap: Promise<void> | null = null;

export function bootstrapSession(): Promise<void> {
  const store = useAuthStore.getState();
  if (store.status !== 'checking') return Promise.resolve();
  bootstrap ??= (async () => {
    try {
      const token = await refreshAccessToken();
      const user = await authApi.me();
      if (user.userType !== 'admin') throw new ApiError('FORBIDDEN', 'Not an admin account', 403);
      useAuthStore.getState().setSession(token, user);
    } catch {
      useAuthStore.getState().clear();
    }
  })();
  return bootstrap;
}

/** Forget the cached bootstrap so the next app load checks again (after logout / expiry). */
export function resetBootstrap() {
  bootstrap = null;
}

// ── Multi-tab sign-out ──
const CHANNEL = 'at-admin-auth';

export function broadcastLogout() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage('logout');
  channel.close();
}

export function onLogoutBroadcast(handler: () => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (event) => {
    if (event.data === 'logout') handler();
  };
  return () => channel.close();
}
