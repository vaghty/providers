/**
 * Service worker registration and the update handshake.
 *
 * Hand-written against `navigator.serviceWorker` rather than using
 * vite-plugin-pwa's `virtual:pwa-register`, which pulls `workbox-window` (~2 KB
 * gzip) into the bundle to do what the ~40 lines below do — and this app already
 * hand-rolls its fetch client, its data hook and its charts for the same reason.
 *
 * The contract with `vite.config.ts` is `skipWaiting: false` + `clientsClaim:
 * false`: a new worker installs and then *waits*. Nothing swaps until the
 * provider accepts, so the dashboard can never reload itself out from under
 * someone editing their schedule. `applyUpdate()` is the only thing that
 * releases it.
 */

const SW_URL = '/sw.js';

/**
 * Dev only. `clients` and `providers` both answer on `localhost` in dev, and a
 * service worker's scope is origin + path — the port is not part of it. So a
 * worker registered by one app happily serves its cached shell to the other, and
 * you end up debugging the wrong bundle. This is the same collision that forced
 * the `vaghty:` / `vaghty.p.` localStorage prefixes.
 *
 * `*.localhost` resolves to 127.0.0.1 without an /etc/hosts entry and still
 * counts as a secure context, so it gives each app a genuinely separate origin.
 */
const EXPECTED_DEV_HOST = 'providers.localhost';

/** Roughly the browser's own update cadence; more often is just noise. */
const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

type UpdateListener = () => void;

const updateListeners = new Set<UpdateListener>();
let waitingWorker: ServiceWorker | null = null;
let registration: ServiceWorkerRegistration | null = null;
let reloading = false;
let lastUpdateCheck = 0;

/**
 * Subscribe to "a new version is installed and waiting".
 *
 * Fires immediately if a worker is already waiting — the update UI is lazily
 * loaded, so it routinely mounts *after* the event it cares about has passed.
 */
export function onUpdateAvailable(listener: UpdateListener): () => void {
  updateListeners.add(listener);
  if (waitingWorker) {
    listener();
  }
  return () => {
    updateListeners.delete(listener);
  };
}

/** True when a new version is installed and waiting to take over. */
export function hasPendingUpdate(): boolean {
  return waitingWorker !== null;
}

function promoteWaiting(worker: ServiceWorker): void {
  waitingWorker = worker;
  for (const listener of updateListeners) {
    listener();
  }
}

/**
 * Release the waiting worker and reload onto it. The reload is driven by
 * `controllerchange` rather than fired directly so the new worker is actually in
 * control before the page reloads — reloading first would just re-run the old one.
 */
export function applyUpdate(): void {
  const worker = waitingWorker;
  if (!worker) return;
  worker.postMessage({ type: 'SKIP_WAITING' });
}

async function unregisterEverything(): Promise<void> {
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((item) => item.unregister()));
    if ('caches' in globalThis) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Nothing to clean up, or storage is denied. Either way there is no worker
    // left to interfere with, which is the only outcome that matters here.
  }
}

function watchForUpdates(reg: ServiceWorkerRegistration): void {
  // A worker installed on a previous page load may already be waiting.
  if (reg.waiting && navigator.serviceWorker.controller) {
    promoteWaiting(reg.waiting);
  }

  reg.addEventListener('updatefound', () => {
    const installing = reg.installing;
    if (!installing) return;
    installing.addEventListener('statechange', () => {
      // `controller` is null on a first-ever install. That is not an update —
      // there is no older version to replace and nothing to ask the user about.
      if (
        installing.state === 'installed' &&
        navigator.serviceWorker.controller
      ) {
        promoteWaiting(installing);
      }
    });
  });
}

function watchForController(): void {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Guarded: without the flag, a controller change racing with another can
    // reload the page twice, and on a slow connection that reads as a crash.
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
}

function watchForVisibility(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !registration) return;
    const now = Date.now();
    if (now - lastUpdateCheck < UPDATE_CHECK_INTERVAL_MS) return;
    lastUpdateCheck = now;
    void registration.update().catch(() => {
      // Offline, or the server is down. The browser retries on its own schedule.
    });
  });
}

/**
 * Register the worker. Safe to call more than once; only the first call registers.
 */
export async function registerPwa(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  if (registration) return;

  if (import.meta.env.DEV) {
    const wanted =
      import.meta.env.VITE_PWA_DEV === '1' &&
      window.location.hostname === EXPECTED_DEV_HOST;
    if (!wanted) {
      // Either the SW is off in this dev session, or a sibling app's worker is
      // squatting this origin. Evict rather than let a stale shell shadow the
      // dev server.
      await unregisterEverything();
      return;
    }
  }

  try {
    registration = await navigator.serviceWorker.register(SW_URL, {
      scope: '/',
    });
    lastUpdateCheck = Date.now();
    watchForUpdates(registration);
    watchForController();
    watchForVisibility();
  } catch {
    // Registration can fail for reasons the app cannot fix — an insecure
    // context, a worker disabled by browser policy, or nginx answering /sw.js
    // with the SPA shell instead of 404. The app must keep working regardless;
    // the PWA layer is an enhancement, never a dependency.
  }
}
