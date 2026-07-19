import { InfoIcon } from '@/components/icons';
import { strings } from '@/lib/strings';

/**
 * Tells a provider why their paid services are not currently bookable.
 *
 * Shown wherever a provider might otherwise conclude their page is broken —
 * a service priced correctly, a working schedule, and no bookings looks
 * identical to a bug from their side.
 */
export function PaymentsDisabledNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="vg-panel border-(--color-held) p-3.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0 text-(--color-held)">
          <InfoIcon />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-(--color-held)">
            {strings.payments.disabledTitle}
          </p>
          {!compact && (
            <>
              <p className="mt-1 text-xs leading-relaxed text-(--color-text-soft)">
                {strings.payments.disabledBody}
              </p>
              <p className="mt-1.5 text-xs text-(--color-text-faint)">
                {strings.payments.disabledHint}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
