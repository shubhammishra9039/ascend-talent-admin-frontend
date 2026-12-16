// @vitest-environment node
import { AxiosError, AxiosHeaders } from 'axios';
import { ApiError, fieldErrors, toApiError } from '@/lib/api/errors';

function axiosError(status: number, data: unknown) {
  const headers = new AxiosHeaders({ 'x-request-id': 'req-1' });
  return new AxiosError('fail', 'ERR', { headers }, null, {
    status,
    data,
    headers,
    statusText: '',
    config: { headers },
  });
}

describe('toApiError', () => {
  it('reads the backend error envelope', () => {
    const err = toApiError(
      axiosError(422, {
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details: [{ field: 'body.reason', message: 'Too short' }] },
      }),
    );
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.status).toBe(422);
    expect(err.requestId).toBe('req-1');
    expect(fieldErrors(err)).toEqual({ reason: 'Too short' });
  });

  it('marks network failures with status 0', () => {
    const err = toApiError(new AxiosError('Network Error', 'ERR_NETWORK'));
    expect(err.isNetworkError).toBe(true);
    expect(err.code).toBe('NETWORK_ERROR');
  });
});
