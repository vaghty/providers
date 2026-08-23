import { useLocation } from 'wouter';
import { useToast } from '@/components/Toast';
import { strings } from '@/lib/strings';
import { WalkInSheet } from '@/features/bookings/WalkInSheet';

/**
 * A route, not a modal over the bookings list.
 *
 * The form is long — a phone, a name, a service list, a date and a time — and
 * it is filled in behind a counter on a phone, often with a client standing
 * there. A modal on a small screen puts all of that in a scroll container
 * inside another scroll container, and one accidental tap on the backdrop
 * loses the lot.
 *
 * Being a URL also means a provider can put it on their home screen, which is
 * the single most-used flow for a busy salon that takes most of its work at
 * the door.
 */
export function WalkInPage() {
  const [, navigate] = useLocation();
  const toast = useToast();

  return (
    <WalkInSheet
      onDone={() => {
        toast.show(strings.walkIn.done);
        // Back to the list rather than to the new booking's detail: a walk-in
        // is recorded between clients, and the next thing the provider wants
        // is the day in front of them, not a receipt for what just happened.
        navigate('/bookings');
      }}
    />
  );
}
