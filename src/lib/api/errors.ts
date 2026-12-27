import axios from 'axios';
import type { ApiErrorDetail, ApiFailure } from '@/types/api';

/** Every failed API call is turned into this, so UI code only handles one error type. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: ApiErrorDetail[];
  readonly requestId?: string;

  constructor(code: string, message: string, status: number, details: ApiErrorDetail[] = [], requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const requestId = error.response?.headers?.['x-request-id'] as string | undefined;
    const body = error.response?.data as Partial<ApiFailure> | undefined;
    if (error.response && body?.error) {
      return new ApiError(body.error.code, body.error.message, error.response.status, body.error.details ?? [], requestId);
    }
    if (error.response) {
      return new ApiError('HTTP_ERROR', error.message, error.response.status, [], requestId);
    }
    return new ApiError('NETWORK_ERROR', 'Cannot reach the server. Check your connection.', 0);
  }
  return new ApiError('UNKNOWN_ERROR', error instanceof Error ? error.message : 'Something went wrong', 0);
}

/**
 * Backend validation details use paths like "body.reason" — strip the location prefix so they match form field names.
 */
export function fieldErrors(error: ApiError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const detail of error.details) {
    if (!detail.field) continue;
    const field = detail.field.replace(/^(body|query|params)\./, '');
    result[field] ??= detail.message;
  }
  return result;
}

/**
 * Text for a toast. Validation errors carry the real reason in `details`
 * (e.g. "Publish at least one lesson before publishing the course"), not in the generic message.
 */
export function errorText(error: unknown): string {
  const e = error instanceof ApiError ? error : toApiError(error);
  const reasons = e.code === 'VALIDATION_ERROR' ? e.details.map((d) => d.message).filter(Boolean) : [];
  return reasons.length ? reasons.join('. ') : e.message;
}
