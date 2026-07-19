import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/errors';
import { query, request } from '@/api/http';
import { setTokens } from '@/auth/tokenStore';

const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Typed accessor for a recorded fetch call's headers — indexing the mock
 *  directly yields `any`, which the lint config rejects outright. */
function headersOfCall(
  mock: ReturnType<typeof vi.fn>,
  index: number,
): Record<string, string> {
  const call = mock.mock.calls[index] as [string, RequestInit] | undefined;
  return (call?.[1]?.headers ?? {}) as Record<string, string>;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('request', () => {
  it('returns the parsed body on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ id: 'abc' })),
    );
    await expect(request<{ id: string }>('/providers/me')).resolves.toEqual({
      id: 'abc',
    });
  });

  it('returns undefined for 204, which has no body to parse', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    );
    await expect(request('/providers/me/services/x', { method: 'DELETE' }))
      .resolves.toBeUndefined();
  });

  it('parses the error envelope into an ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          { error: { code: 'USERNAME_TAKEN', message: 'گرفته شده' } },
          409,
        ),
      ),
    );
    await expect(request('/providers/me/username', { method: 'POST' }))
      .rejects.toMatchObject({ code: 'USERNAME_TAKEN', status: 409 });
  });

  it('survives an error response that is not JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('<html>502</html>', { status: 502 })),
    );
    await expect(request('/providers/me')).rejects.toMatchObject({
      code: 'UNKNOWN',
      status: 502,
    });
  });

  it('reports a transport failure as NETWORK_ERROR, not as an unknown 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(request('/providers/me')).rejects.toBeInstanceOf(ApiError);
    await expect(request('/providers/me')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('omits the Authorization header when auth is not requested', async () => {
    setTokens('access-1', 'refresh-1');
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    await request('/public/providers/reza');

    const headers = headersOfCall(fetchMock, 0);
    expect(headers['authorization']).toBeUndefined();
    expect(headers['x-lang']).toBe('fa');
  });

  it('attaches the Bearer token when auth is requested', async () => {
    setTokens('access-1', 'refresh-1');
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    await request('/providers/me', { auth: true });

    expect(headersOfCall(fetchMock, 0)['authorization']).toBe('Bearer access-1');
  });

  it('lets the browser set the multipart boundary on a FormData body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    await request('/providers/me/photos', {
      method: 'POST',
      formData: new FormData(),
    });

    expect(headersOfCall(fetchMock, 0)['content-type']).toBeUndefined();
  });

  it('omits content-type on a bodyless POST', async () => {
    // Regression: Fastify rejects an empty body that still declares
    // `application/json` ("Body cannot be empty..."), which surfaced as a 500
    // on every no-body endpoint — cancel, confirm, calendar-feed rotate.
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    await request('/reservations/abc/cancel', { method: 'POST' });

    expect(headersOfCall(fetchMock, 0)['content-type']).toBeUndefined();
  });

  it('sets content-type when a body is actually sent', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    await request('/reservations/abc/cancel', {
      method: 'POST',
      body: { reason: 'sick' },
    });

    expect(headersOfCall(fetchMock, 0)['content-type']).toBe('application/json');
  });

  it('sends no body at all on a bodyless POST', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}));
    vi.stubGlobal('fetch', fetchMock);

    await request('/providers/me/calendar-feed', { method: 'POST' });

    const call = fetchMock.mock.calls[0] as [string, RequestInit] | undefined;
    expect(call?.[1]?.body).toBeUndefined();
  });

  it('refreshes once on 401 and replays the original request', async () => {
    setTokens('stale', 'refresh-1');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401),
      )
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: 'fresh', refreshToken: 'refresh-2' }),
      )
      .mockResolvedValueOnce(jsonResponse({ id: 'me' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(request('/providers/me', { auth: true })).resolves.toEqual({
      id: 'me',
    });

    expect(headersOfCall(fetchMock, 2)['authorization']).toBe('Bearer fresh');
  });

  it('does not attempt a refresh on a 401 from an unauthenticated call', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401));
    vi.stubGlobal('fetch', fetchMock);

    await expect(request('/public/providers/reza')).rejects.toMatchObject({
      status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('issues exactly one refresh for two parallel 401s', async () => {
    // The backend revokes the whole token family on refresh-token reuse, so a
    // second concurrent refresh would log the provider out. This is the test
    // that pins that behaviour.
    setTokens('stale', 'refresh-1');
    let refreshCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.endsWith('/auth/refresh')) {
          refreshCalls += 1;
          return Promise.resolve(
            jsonResponse({ accessToken: 'fresh', refreshToken: 'refresh-2' }),
          );
        }
        return Promise.resolve(
          getAuthHeaderWasFresh()
            ? jsonResponse({ ok: true })
            : jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401),
        );
      }),
    );

    function getAuthHeaderWasFresh() {
      return store.get('vaghty.p.at') === 'fresh';
    }

    await Promise.all([
      request('/providers/me', { auth: true }),
      request('/providers/me/services', { auth: true }),
    ]);

    expect(refreshCalls).toBe(1);
  });

  it('gives up and propagates when the refresh itself fails', async () => {
    setTokens('stale', 'refresh-1');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ error: { code: 'UNAUTHORIZED' } }, 401),
      ),
    );

    await expect(request('/providers/me', { auth: true })).rejects.toMatchObject({
      status: 401,
    });
    expect(store.get('vaghty.p.at')).toBeUndefined();
  });
});

describe('query', () => {
  it('serializes present params', () => {
    expect(query({ page: 1, limit: 20 })).toBe('?page=1&limit=20');
  });

  it('drops undefined, null and empty values so forbidNonWhitelisted never trips', () => {
    expect(query({ page: 1, status: undefined, q: '', to: null })).toBe('?page=1');
  });

  it('returns an empty string when nothing survives', () => {
    expect(query({ status: undefined })).toBe('');
  });

  it('encodes special characters', () => {
    expect(query({ q: 'رضا محمدی' })).toContain('q=');
  });
});
