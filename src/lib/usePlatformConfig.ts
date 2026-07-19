import { getPlatformConfig } from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import type { PlatformConfig } from '@/api/types';

/**
 * Platform capabilities, read from the same public endpoint the client
 * booking page uses — so the provider is never told something different about
 * what is bookable than their own customers see.
 *
 * A failed fetch resolves to "payments enabled". Degrading permissively is
 * correct here: this only drives advisory copy, and wrongly telling a provider
 * their paid services are unbookable is worse than staying quiet.
 */
export function usePlatformConfig(): {
  config: PlatformConfig | null;
  paymentsEnabled: boolean;
} {
  const state = useFetch<PlatformConfig>((signal) => getPlatformConfig(signal));
  return {
    config: state.data,
    paymentsEnabled: state.data?.paymentsEnabled ?? true,
  };
}
