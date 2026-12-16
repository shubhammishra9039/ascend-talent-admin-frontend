import { create } from 'zustand';
import type { User } from '@/features/auth/types';

export type AuthStatus = 'checking' | 'authenticated' | 'guest';

interface AuthState {
  /** Kept in memory only — never persisted, so XSS cannot read it from storage. */
  accessToken: string | null;
  user: User | null;
  status: AuthStatus;
  setAccessToken: (token: string) => void;
  setSession: (token: string, user: User) => void;
  setUser: (user: User) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: null,
  user: null,
  status: 'checking',
  setAccessToken: (accessToken) => set({ accessToken }),
  setSession: (accessToken, user) => set({ accessToken, user, status: 'authenticated' }),
  setUser: (user) => set({ user }),
  clear: () => set({ accessToken: null, user: null, status: 'guest' }),
}));
