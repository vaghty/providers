/**
 * Keys are namespaced `vaghty.p.*` on purpose.
 *
 * In production this app and the clients app are separate origins, but in
 * local development both are `localhost` and share one localStorage — an
 * unprefixed key would have a provider login silently overwrite a client
 * session, and vice versa, on every context switch.
 *
 * Trade-off recorded deliberately: both tokens live in localStorage so a
 * reload restores the session without a refresh round-trip. The XSS exposure
 * that buys is bounded by the backend rotating refresh tokens on every use and
 * revoking the whole family on reuse.
 */
const ACCESS_KEY = 'vaghty.p.at';
const REFRESH_KEY = 'vaghty.p.rt';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode — the in-memory session still works for this tab.
  }
}

export function getAccessToken(): string | null {
  return read(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return read(REFRESH_KEY);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  write(ACCESS_KEY, accessToken);
  write(REFRESH_KEY, refreshToken);
}

export function clearTokens(): void {
  try {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    // Nothing to clear.
  }
}
