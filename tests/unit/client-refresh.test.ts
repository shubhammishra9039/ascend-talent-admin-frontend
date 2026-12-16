// @vitest-environment node
import { http as mswHttp, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { apiGet, refreshAccessToken, setSessionExpiredHandler } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';

const API = 'http://api.test/api/v1';
let refreshCalls = 0;
let validToken = 'token-2';

const server = setupServer(
  mswHttp.post(`${API}/admin/auth/refresh`, ({ request }) => {
    refreshCalls += 1;
    if (request.headers.get('x-requested-with') !== 'XMLHttpRequest') {
      return HttpResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'csrf' } }, { status: 403 });
    }
    return HttpResponse.json({ success: true, data: { accessToken: validToken, accessTokenExpiresIn: 900 } });
  }),
  mswHttp.get(`${API}/secure`, ({ request }) => {
    if (request.headers.get('authorization') !== `Bearer ${validToken}`) {
      return HttpResponse.json({ success: false, error: { code: 'TOKEN_INVALID', message: 'expired' } }, { status: 401 });
    }
    return HttpResponse.json({ success: true, data: { ok: true } });
  }),
);

beforeAll(() => server.listen());
afterAll(() => server.close());
beforeEach(() => {
  refreshCalls = 0;
  validToken = 'token-2';
  useAuthStore.setState({ accessToken: 'token-1', user: null, status: 'authenticated' });
});
afterEach(() => server.resetHandlers());

describe('silent refresh', () => {
  it('runs a single refresh for parallel callers (refresh tokens must never be reused)', async () => {
    const tokens = await Promise.all([refreshAccessToken(), refreshAccessToken(), refreshAccessToken()]);
    expect(tokens).toEqual(['token-2', 'token-2', 'token-2']);
    expect(refreshCalls).toBe(1);
    expect(useAuthStore.getState().accessToken).toBe('token-2');
  });

  it('refreshes once on 401 and retries every waiting request', async () => {
    const results = await Promise.all([apiGet('/secure'), apiGet('/secure'), apiGet('/secure')]);
    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(refreshCalls).toBe(1);
  });

  it('reports an expired session when the refresh fails', async () => {
    server.use(
      mswHttp.post(`${API}/admin/auth/refresh`, () =>
        HttpResponse.json({ success: false, error: { code: 'REFRESH_TOKEN_INVALID', message: 'expired' } }, { status: 401 }),
      ),
    );
    const onExpired = vi.fn();
    setSessionExpiredHandler(onExpired);
    await expect(apiGet('/secure')).rejects.toMatchObject({ status: 401 });
    expect(onExpired).toHaveBeenCalledOnce();
  });
});
