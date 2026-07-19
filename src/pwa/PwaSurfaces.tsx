import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { strings } from '@/lib/strings';
import { useConnectivity } from '@/lib/useConnectivity';
import { applyUpdate, onUpdateAvailable } from '@/pwa/registerPwa';
import { InstallGuide } from '@/pwa/InstallGuide';
import { onOpenInstallGuide } from '@/pwa/guideBus';
import { shouldOfferInstall } from '@/pwa/installPolicy';
import { detectPlatform, isStandalone, type Platform } from '@/pwa/platform';
import {
  isUpdateDismissible,
  markOffered,
  recordDismissal,
} from '@/pwa/updatePolicy';
import {
  countSession,
  readInstallDismissedAt,
  readNagState,
  writeInstallDismissedAt,
  writeNagState,
} from '@/pwa/storage';

/**
 * Every PWA-owned piece of chrome, in one lazily-loaded module, mounted inside
 * the shell's `<main>` above `SetupBanner`. They share that component's banner
 * idiom on purpose — a provider should not have to learn a second visual
 * language for "the app is telling me something".
 */

interface PwaSurfacesProps {
  /** Gates the install prompt so it never stacks with `SetupBanner`. */
  profileComplete: boolean;
}

/**
 * Not dismissible and no timeout, unlike a toast. On a dashboard that sits open
 * on a counter all day this is the difference between a provider trusting an
 * agenda that stopped updating twenty minutes ago and knowing not to.
 */
function OfflineBar() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="vg-panel mb-3 rounded-(--radius-md) px-4 py-2 text-center text-sm text-(--color-danger)"
    >
      {strings.pwa.offline}
    </div>
  );
}

function UpdateBanner() {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [dismissible, setDismissible] = useState(true);

  useEffect(
    () =>
      onUpdateAvailable(() => {
        const now = Date.now();
        const state = markOffered(readNagState(), now);
        writeNagState(state);
        setDismissible(isUpdateDismissible(state, now));
        setAvailable(true);
      }),
    [],
  );

  const dismiss = useCallback(() => {
    writeNagState(recordDismissal(readNagState(), Date.now()));
    setDismissed(true);
  }, []);

  if (!available) return null;
  if (dismissed && dismissible) return null;

  return (
    <div className="vg-panel mb-3 flex flex-wrap items-center gap-3 rounded-(--radius-md) px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-(--color-text)">
          {strings.pwa.updateTitle}
        </p>
        <p className="text-sm text-(--color-text-soft)">
          {strings.pwa.updateBody}
        </p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={applyUpdate}>
          {strings.pwa.updateAction}
        </Button>
        {dismissible && (
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {strings.pwa.updateDismiss}
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Owns both the install banner and the guide sheet.
 *
 * Always mounted, even when `bannerAllowed` is false, because it also hosts the
 * guide-bus listener — the «راهنمای نصب روی گوشی» row in Settings has to work
 * regardless of whether an update banner is occupying the prompt slot.
 */
function InstallBanner({
  profileComplete,
  bannerAllowed,
}: PwaSurfacesProps & { bannerAllowed: boolean }) {
  const [location] = useLocation();
  // Derived at init rather than from an effect: all inputs are readable
  // synchronously, so an effect would render once with wrong values and then
  // correct itself — a visible flash of a banner that should never show.
  // `countSession` is idempotent within a session, so StrictMode's double
  // invocation of these initialisers does not inflate the visit count.
  const [platform] = useState<Platform>(() =>
    detectPlatform(navigator.userAgent),
  );
  const [standalone, setStandalone] = useState(isStandalone);
  const [offer, setOffer] = useState(() =>
    shouldOfferInstall(
      {
        path: window.location.pathname,
        sessionCount: countSession(),
        dismissedAt: readInstallDismissedAt(),
        standalone: isStandalone(),
        platform: detectPlatform(navigator.userAgent),
        profileComplete,
      },
      Date.now(),
    ),
  );
  const [dismissed, setDismissed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  // Chrome's beforeinstallprompt. Typed locally rather than pulled from a lib —
  // it is not in the DOM lib and this is the only place it is used.
  const [deferred, setDeferred] = useState<
    (Event & { prompt: () => Promise<void> }) | null
  >(null);

  useEffect(() => {
    function handleBeforeInstall(event: Event) {
      // Suppress Chrome's own mini-infobar so the ask happens on our terms.
      event.preventDefault();
      setDeferred(event as Event & { prompt: () => Promise<void> });
    }

    function handleInstalled() {
      setOffer(false);
      setStandalone(true);
      // Far-future stamp: installed is permanent as far as this prompt cares.
      writeInstallDismissedAt(Number.MAX_SAFE_INTEGER);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    // Opened deliberately from Settings. That path ignores the trigger policy
    // entirely — a provider who went looking for the guide gets it wherever
    // they are, including in an in-app browser where the answer is "open in
    // Safari first".
    const unsubscribe = onOpenInstallGuide(() => setGuideOpen(true));

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      unsubscribe();
    };
  }, []);

  const dismiss = useCallback(() => {
    writeInstallDismissedAt(Date.now());
    setDismissed(true);
  }, []);

  const nativeInstall = useCallback(() => {
    void deferred?.prompt();
    setGuideOpen(false);
    setDismissed(true);
  }, [deferred]);

  // Re-checked against the live route: the policy runs on mount, but navigating
  // away must take the banner with it without waiting for a remount.
  const showBanner = bannerAllowed && offer && !dismissed && location === '/';

  return (
    <>
      {showBanner && (
        <div className="vg-panel mb-3 flex flex-wrap items-center gap-3 rounded-(--radius-md) px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-(--color-text)">
              {strings.pwa.installTitle}
            </p>
            <p className="text-sm text-(--color-text-soft)">
              {strings.pwa.installBody}
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setGuideOpen(true)}>
              {strings.pwa.installAction}
            </Button>
            <Button size="sm" variant="ghost" onClick={dismiss}>
              {strings.pwa.installDismiss}
            </Button>
          </div>
        </div>
      )}

      <InstallGuide
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        platform={platform}
        standalone={standalone}
        onNativeInstall={deferred ? nativeInstall : undefined}
      />
    </>
  );
}

/** Only one prompt at a time: an unapplied update outranks an install offer. */
export default function PwaSurfaces({ profileComplete }: PwaSurfacesProps) {
  const connectivity = useConnectivity();
  const [updatePending, setUpdatePending] = useState(false);

  useEffect(() => onUpdateAvailable(() => setUpdatePending(true)), []);

  return (
    <>
      {connectivity === 'offline' && <OfflineBar />}
      {updatePending && <UpdateBanner />}
      {/* Always mounted — it hosts the guide sheet and the guide-bus listener,
          which the Settings row needs whether or not a banner is showing. Only
          the banner itself yields to a pending update. */}
      <InstallBanner
        profileComplete={profileComplete}
        bannerAllowed={!updatePending}
      />
    </>
  );
}
