import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/lib/env';
import { useAuthStore } from '@/stores/auth-store';
import type { AccessTokenResponse } from '@/features/auth/types';
import type { ApiSuccess, Paginated } from '@/types/api';
import { toApiError } from './errors';

/**
 * One Axios instance for the whole panel.
 * - `withCredentials` so the httpOnly refresh cookie travels on /admin/auth/* calls.
 * - `X-Requested-With` is the backend's CSRF check for cookie endpoints.
 */
export const http = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: 20_000,
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
});

http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Silent refresh ────────────────────────────────────────────────────────────
// The backend treats a reused refresh token as theft and ends the session, so a refresh must never run twice
// with the same cookie: one in-flight promise per tab, and a Web Lock so tabs take turns.

let refreshInFlight: Promise<string> | null = null;

async function callRefresh(): Promise<string> {
  const { data } = await axios.post<ApiSuccess<AccessTokenResponse>>(`${env.apiUrl}/admin/auth/refresh`, null, {
    withCredentials: true,
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    timeout: 15_000,
  });
  return data.data.accessToken;
}

export function refreshAccessToken(): Promise<string> {
  refreshInFlight ??= (async () => {
    try {
      const token =
        typeof navigator !== 'undefined' && navigator.locks
          ? await navigator.locks.request('at-admin-refresh', callRefresh)
          : await callRefresh();
      useAuthStore.getState().setAccessToken(token);
      return token;
    } catch (error) {
      throw toApiError(error);
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/** Called when the session cannot be recovered; the AuthGuard redirects to /login. */
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

const NO_REFRESH_PATHS = ['/admin/auth/login', '/admin/auth/refresh', '/admin/auth/password'];

http.interceptors.response.use(undefined, async (error) => {
  if (error?.response?.data instanceof Blob && error.response.data.type.includes('json')) {
    try {
      error.response.data = JSON.parse(await error.response.data.text());
    } catch {
      /* keep the blob */
    }
  }
  const config = error?.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  const status: number | undefined = error?.response?.status;
  const url = config?.url ?? '';

  if (status === 401 && config && !config._retried && !NO_REFRESH_PATHS.some((p) => url.startsWith(p))) {
    config._retried = true;
    try {
      const token = await refreshAccessToken();
      config.headers.Authorization = `Bearer ${token}`;
      return http(config);
    } catch {
      onSessionExpired?.();
    }
  }
  throw toApiError(error);
});

// ── Typed helpers: unwrap the { success, data, meta } envelope ─────────────────

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await http.get<ApiSuccess<T>>(url, config);
  return res.data.data;
}

export async function apiGetPage<T>(url: string, params?: object): Promise<Paginated<T>> {
  const res = await http.get<ApiSuccess<T[]>>(url, { params: cleanParams(params) });
  const meta = res.data.meta ?? { page: 1, limit: res.data.data.length, total: res.data.data.length, totalPages: 1 };
  return { items: res.data.data, meta };
}

export async function apiPost<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await http.post<ApiSuccess<T>>(url, body, config);
  return res.data.data;
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.patch<ApiSuccess<T>>(url, body);
  return res.data.data;
}

export async function apiPut<T>(url: string, body?: unknown): Promise<T> {
  const res = await http.put<ApiSuccess<T>>(url, body);
  return res.data.data;
}

export async function apiDelete<T>(url: string): Promise<T> {
  const res = await http.delete<ApiSuccess<T>>(url);
  return res.data.data;
}

/** Drops empty filters so URLs stay short and the backend's zod schemas don't see "" values. */
function cleanParams(params?: object) {
  if (!params) return undefined;
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
}

/** Downloads a file endpoint (CSV export) with the admin's token and saves it with the server's file name. */
export async function apiDownload(url: string, params: object | undefined, fallbackName: string) {
  const res = await http.get<Blob>(url, { params: cleanParams(params), responseType: 'blob', timeout: 60_000 });
  const disposition = String(res.headers['content-disposition'] ?? '');
  const name = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? fallbackName;
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}
