import { API_BASE_URL } from '@/lib/env';
import { ApiError } from '@/api/errors';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from '@/auth/tokenStore';

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface RequestOptions {
  method?: Method;
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
  /** Sent as multipart instead of JSON — photo upload. */
  formData?: FormData;
}

interface ErrorResponseBody {
  error?: {
    code?: string;
    message?: string;
    details?: string[];
  };
}

const authFailureListeners = new Set<() => void>();

/** Subscribed by the session layer to force a sign-out when refresh fails.
 *  Exists so `api/` never has to import React or the session context. */
export function onAuthFailure(listener: () => void): () => void {
  authFailureListeners.add(listener);
  return () => authFailureListeners.delete(listener);
}

function notifyAuthFailure(): void {
  for (const listener of authFailureListeners) listener();
}

type Reachability = 'reachable' | 'unreachable';

const reachabilityListeners = new Set<(state: Reachability) => void>();

/** Subscribed by `useConnectivity` to drive the offline banner.
 *
 *  Reaching the API is the only connectivity signal worth trusting.
 *  `navigator.onLine` reports whether the device has a network route, which on
 *  the networks this app runs over is routinely `true` while every request
 *  fails; its useful signal is the negative one, and `useConnectivity` combines
 *  both. Lives here, next to `onAuthFailure`, so `api/` stays React-free. */
export function onReachabilityChange(
  listener: (state: Reachability) => void,
): () => void {
  reachabilityListeners.add(listener);
  return () => reachabilityListeners.delete(listener);
}

function notifyReachability(state: Reachability): void {
  for (const listener of reachabilityListeners) listener(state);
}

async function rawRequest<T>(path: string, options: RequestOptions): Promise<T> {
  const headers: Record<string, string> = { 'x-lang': 'fa' };

  // Only declare a JSON content-type when a JSON body is actually being sent.
  // A bodyless POST that still announces `application/json` is rejected
  // outright by Fastify ("Body cannot be empty when content-type is set to
  // 'application/json'"), which surfaces as a 500 on every no-body endpoint —
  // cancel, calendar-feed rotate, confirm. Omitting the header on a bodyless
  // request is also simply correct HTTP.
  //
  // FormData is excluded for a different reason: the browser must set the
  // multipart boundary itself, and a hand-set content-type would produce a
  // request the server cannot parse.
  if (options.body !== undefined && !options.formData) {
    headers['content-type'] = 'application/json';
  }

  if (options.auth) {
    const token = getAccessToken();
    if (token) headers['authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.formData ??
        (options.body !== undefined ? JSON.stringify(options.body) : undefined),
      signal: options.signal,
    });
  } catch {
    // An abort is not evidence the API is unreachable — switching calendar days
    // aborts in-flight requests constantly — so it must not flip the banner on.
    if (!options.signal?.aborted) notifyReachability('unreachable');
    throw new ApiError({
      code: 'NETWORK_ERROR',
      status: 0,
      message: 'ارتباط با سرور برقرار نشد.',
    });
  }

  // Any answer at all, including 4xx/5xx, proves the API is reachable.
  notifyReachability('reachable');

  if (response.status === 204) return undefined as T;

  if (!response.ok) {
    let body: ErrorResponseBody | null = null;
    try {
      body = (await response.json()) as ErrorResponseBody;
    } catch {
      body = null;
    }
    throw new ApiError({
      code: body?.error?.code ?? 'UNKNOWN',
      status: response.status,
      message: body?.error?.message ?? 'خطای غیرمنتظره‌ای رخ داد.',
      details: body?.error?.details,
    });
  }

  return (await response.json()) as T;
}

async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  try {
    const tokens = await rawRequest<{
      accessToken: string;
      refreshToken: string;
    }>('/auth/refresh', { method: 'POST', body: { refreshToken } });
    setTokens(tokens.accessToken, tokens.refreshToken);
    return true;
  } catch {
    clearTokens();
    notifyAuthFailure();
    return false;
  }
}

let refreshInFlight: Promise<boolean> | null = null;

export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  try {
    return await rawRequest<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && options.auth) {
      // Single-flight is mandatory, not an optimisation: the backend revokes
      // the entire token family when a refresh token is reused, so two
      // parallel refreshes would log the provider out mid-action.
      refreshInFlight ??= refreshTokens().finally(() => {
        refreshInFlight = null;
      });
      const refreshed = await refreshInFlight;
      if (refreshed) return await rawRequest<T>(path, options);
    }
    throw error;
  }
}

/** Builds a query string, dropping undefined/empty params so the backend's
 *  `forbidNonWhitelisted` validation never sees a stray key. */
export function query(
  params: Record<string, string | number | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const serialized = search.toString();
  return serialized ? `?${serialized}` : '';
}
