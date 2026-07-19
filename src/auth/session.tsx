import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getMe } from '@/api/providers';
import { logout as logoutRequest } from '@/api/auth';
import { onAuthFailure } from '@/api/http';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from '@/auth/tokenStore';
import { purgeRuntimeCaches } from '@/pwa/purge';
import type { Provider } from '@/api/types';

export type SessionStatus = 'restoring' | 'authenticated' | 'anonymous';

interface SessionValue {
  status: SessionStatus;
  provider: Provider | null;
  signIn: (accessToken: string, refreshToken: string) => Promise<void>;
  signOut: () => void;
  /** Refresh the cached provider after a profile/service/hours change, so
   *  `profileComplete` and the header stay truthful. */
  reloadProvider: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

function hasStoredTokens(): boolean {
  return Boolean(getAccessToken() ?? getRefreshToken());
}

export function SessionProvider({ children }: { children: ReactNode }) {
  // Derived at init rather than set from an effect: with no stored tokens
  // there is nothing to restore, and starting in 'restoring' only to
  // immediately correct it causes a cascading render and a spinner flash.
  const [status, setStatus] = useState<SessionStatus>(() =>
    hasStoredTokens() ? 'restoring' : 'anonymous',
  );
  const [provider, setProvider] = useState<Provider | null>(null);
  // StrictMode double-mounts in development; without this the restore would
  // fire twice and race itself.
  const restored = useRef(false);

  const signOut = useCallback(() => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      // Best effort — a failed revoke must not block the user from leaving.
      void logoutRequest(refreshToken).catch(() => undefined);
    }
    clearTokens();
    // Fire-and-forget, deliberately not awaited: a hung caches.delete() must
    // never keep someone on an authenticated screen after they tapped sign out.
    // This also runs on a forced sign-out (it is the `onAuthFailure` handler),
    // which is the case that matters most — a revoked token family means the
    // session ended somewhere else.
    void purgeRuntimeCaches();
    setProvider(null);
    setStatus('anonymous');
  }, []);

  const loadProvider = useCallback(async () => {
    const me = await getMe();
    setProvider(me);
    setStatus('authenticated');
  }, []);

  const signIn = useCallback(
    async (accessToken: string, refreshToken: string) => {
      setTokens(accessToken, refreshToken);
      await loadProvider();
    },
    [loadProvider],
  );

  const reloadProvider = useCallback(async () => {
    if (!getAccessToken()) return;
    await loadProvider();
  }, [loadProvider]);

  useEffect(() => {
    if (restored.current) return;
    restored.current = true;

    if (!hasStoredTokens()) return;

    // Restoring a session is genuinely "subscribe to an external system on
    // mount" — it reads localStorage and calls the API — which is the case
    // effects exist for. The rule cannot distinguish that from a derived-state
    // cascade, and the state here settles exactly once.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProvider().catch(() => {
      clearTokens();
      setStatus('anonymous');
    });
  }, [loadProvider]);

  useEffect(() => onAuthFailure(() => signOut()), [signOut]);

  const value = useMemo<SessionValue>(
    () => ({ status, provider, signIn, signOut, reloadProvider }),
    [status, provider, signIn, signOut, reloadProvider],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionValue {
  const value = use(SessionContext);
  if (!value) throw new Error('useSession must be used inside a SessionProvider');
  return value;
}
