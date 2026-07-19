import type { StatusTone } from '@/components/StatusChip';
import type { ReservationStatus } from '@/api/types';

/**
 * One status→tone map for the whole app.
 *
 * Previously duplicated in HomePage; a second copy is how the calendar ends up
 * calling a no-show red on one screen and amber on another, which quietly
 * teaches a provider that the colours mean nothing.
 */
export const STATUS_TONE: Record<ReservationStatus, StatusTone> = {
  held: 'held',
  confirmed: 'accent',
  completed: 'success',
  no_show_client: 'reserved',
  no_show_provider: 'reserved',
  cancelled_client: 'neutral',
  cancelled_provider: 'neutral',
};
