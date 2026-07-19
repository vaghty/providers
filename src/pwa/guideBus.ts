/**
 * Lets anything in the app open the install guide.
 *
 * A module-level emitter rather than context, for two reasons: the guide lives
 * in a lazily-loaded chunk that the opener must not pull into its own bundle
 * (the settings page imports only the function below — a few bytes), and
 * threading an `onOpenGuide` prop from AppShell down into a settings row would
 * be plumbing that exists solely to move one boolean.
 *
 * Same shape as the `onAuthFailure` / `onReachabilityChange` registries in
 * `api/http.ts`, so it is a pattern already used here rather than a new one.
 */

const listeners = new Set<() => void>();

export function onOpenInstallGuide(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function openInstallGuide(): void {
  for (const listener of listeners) listener();
}
