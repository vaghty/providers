/// <reference types="vite/client" />

/** Typing these explicitly is what keeps `lib/env.ts` free of `any`.
 *  Declared optional on purpose — `env.ts` is the single place that asserts
 *  their presence, and it throws loudly at module load if one is missing. */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_UPLOADS_BASE_URL?: string;
  readonly VITE_CLIENTS_BASE_URL?: string;
  /** '1' opts dev builds into a real service worker. See src/pwa/registerPwa.ts. */
  readonly VITE_PWA_DEV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
