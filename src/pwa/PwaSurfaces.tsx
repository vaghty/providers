import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { strings } from '@/lib/strings';
import { useConnectivity } from '@/lib/useConnectivity';
import { applyUpdate, onUpdateAvailable } from '@/pwa/registerPwa';
import {
  detectPlatform,
  shouldOfferInstall,
  type InstallPlatform,
} from '@/pwa/installPolicy';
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

function InstallBanner({ profileComplete }: PwaSurfacesProps) {
  const [location] = useLocation();
  const [platform, setPlatform] = useState<InstallPlatform>('none');
  const [dismissed, setDismissed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Chrome's beforeinstallprompt. Typed locally rather than pulled from a lib —
  // it is not in the DOM lib and this is the only place it is used.
  const [deferred, setDeferred] = useState<
    (Event & { prompt: () => Promise<void> }) | null
  >(null);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      // iOS-only, and not in the DOM lib.
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    function evaluate(promptEvent: typeof deferred) {
      const detected = detectPlatform(navigator.userAgent, promptEvent !== null);
      const offer = shouldOfferInstall(
        {
          path: window.location.pathname,
          sessionCount: countSession(),
          dismissedAt: readInstallDismissedAt(),
          standalone,
          platform: detected,
          profileComplete,
        },
        Date.now(),
      );
      setPlatform(offer ? detected : 'none');
    }

    function handleBeforeInstall(event: Event) {
      // Suppress Chrome's own mini-infobar so the ask happens on our terms.
      event.preventDefault();
      const typed = event as Event & { prompt: () => Promise<void> };
      setDeferred(typed);
      evaluate(typed);
    }

    function handleInstalled() {
      setPlatform('none');
      // Far-future stamp: installed is permanent as far as this prompt cares.
      writeInstallDismissedAt(Number.MAX_SAFE_INTEGER);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    evaluate(null);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [profileComplete]);

  const dismiss = useCallback(() => {
    writeInstallDismissedAt(Date.now());
    setDismissed(true);
  }, []);

  const install = useCallback(() => {
    if (platform === 'ios') {
      setSheetOpen(true);
      return;
    }
    void deferred?.prompt();
    setDismissed(true);
  }, [platform, deferred]);

  // Re-checked against the live route: the policy runs on mount, but navigating
  // away must take the banner with it without waiting for a remount.
  if (dismissed || platform === 'none' || location !== '/') return null;

  return (
    <>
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
          <Button size="sm" onClick={install}>
            {strings.pwa.installAction}
          </Button>
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {strings.pwa.installDismiss}
          </Button>
        </div>
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={strings.pwa.iosSheetTitle}
        footer={
          <Button block onClick={() => setSheetOpen(false)}>
            {strings.pwa.iosSheetClose}
          </Button>
        }
      >
        <ol className="flex list-inside list-decimal flex-col gap-2 text-sm text-(--color-text-soft)">
          <li>{strings.pwa.iosStep1}</li>
          <li>{strings.pwa.iosStep2}</li>
          <li>{strings.pwa.iosStep3}</li>
        </ol>
      </Sheet>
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
      {updatePending ? (
        <UpdateBanner />
      ) : (
        <InstallBanner profileComplete={profileComplete} />
      )}
    </>
  );
}
