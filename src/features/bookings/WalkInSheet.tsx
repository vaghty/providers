import { useMemo, useState } from 'react';
import { createWalkIn, listServices } from '@/api/providers';
import { useFetch } from '@/lib/useFetch';
import { normalizeIranMobile } from '@/domain/phone';
import { formatToman } from '@/domain/money';
import { minutesToTimeLabel, tehranMinutesOfDay, todayInTehran } from '@/domain/time';
import { strings } from '@/lib/strings';
import { describeError } from '@/lib/strings';
import { Button, Callout, Card, CardTitle, Field, Input } from '@/ui';
import type { Service } from '@/api/types';

/**
 * Recording a booking taken at the door.
 *
 * ── WHY THE PHONE IS REQUIRED AND THE NAME IS NOT ────────────────────────
 *
 * The server demands the phone and treats the name as optional, and the UI
 * says WHY rather than just marking one with an asterisk. A phone number is
 * the only identity a client has on Vaghty: it is what joins this visit to
 * their history, their credibility and any booking they later make
 * themselves. A walk-in filed without one is a row that belongs to nobody.
 *
 * The name is used only when the number is new. An existing client's own
 * name is never overwritten by a provider typing it differently — which is
 * worth stating, because a provider who sees their own spelling not take
 * effect will otherwise assume the form is broken.
 *
 * ── THE ZERO-FEE BEHAVIOUR IS STATED, NOT IMPLIED ────────────────────────
 *
 * No deposit, no guarantee fee, no commission. The plan calls for this to be
 * in the UI and it is the reason a provider uses this screen at all instead
 * of asking the client to book on their phone. Leaving it to be inferred
 * from an absence of numbers is how a provider concludes they are being
 * charged for their own walk-ins.
 *
 * ── AND SO IS THE SILENCE ────────────────────────────────────────────────
 *
 * Neither party is texted. That is deliberate on the server and it is
 * surprising: everything else in this product sends an SMS. A provider who
 * expects the client to get a confirmation and watches nothing arrive will
 * file a bug, so the form says so before they submit.
 */
export function WalkInSheet({ onDone }: { onDone: () => void }) {
  const { data: services } = useFetch<Service[]>('services', (signal) =>
    listServices(signal),
  );

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState(() => todayInTehran());
  const [time, setTime] = useState(minutesToApiTimeOfNow);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Only active services. A soft-deactivated one is not something the
  // provider still performs, and offering it here would file today's visit
  // against a price they stopped charging.
  const bookable = useMemo(
    () => (services ?? []).filter((service) => service.active),
    [services],
  );

  const chosen = bookable.filter((service) => selected.includes(service.id));
  const totalRial = chosen.reduce((sum, service) => sum + service.priceRial, 0);
  const totalMin = chosen.reduce((sum, service) => sum + service.durationMin, 0);

  const e164 = normalizeIranMobile(phone);
  const phoneError =
    phone.trim() === '' || e164 !== null ? null : strings.walkIn.invalidPhone;

  const ready =
    !submitting && e164 !== null && chosen.length > 0 && date !== '' && time !== '';

  async function submit() {
    if (!ready || e164 === null) return;
    setSubmitting(true);
    setError(null);
    try {
      await createWalkIn({
        serviceIds: selected,
        // Built as a Tehran-local instant and sent as UTC. Composing
        // `${date}T${time}:00Z` instead would file a 14:30 walk-in at 18:00
        // Tehran — every walk-in in the product off by three and a half
        // hours, in the direction that makes it overlap the next booking.
        startTime: new Date(`${date}T${time}:00+03:30`).toISOString(),
        phone: e164,
        clientName: name.trim() || undefined,
      });
      onDone();
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardTitle>{strings.walkIn.title}</CardTitle>

      <Callout tone="accent">{strings.walkIn.intro}</Callout>

      <Field label={strings.walkIn.phone} hint={strings.walkIn.phoneHint} error={phoneError}>
        {(props) => (
          <Input
            {...props}
            value={phone}
            dir="ltr"
            inputMode="tel"
            autoComplete="tel"
            onChange={(event) => setPhone(event.target.value)}
          />
        )}
      </Field>

      <Field label={strings.walkIn.name} hint={strings.walkIn.nameHint}>
        {(props) => (
          <Input
            {...props}
            value={name}
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
          />
        )}
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="vg-field__label">{strings.walkIn.services}</legend>
        <p className="vg-field__hint">{strings.walkIn.servicesHint}</p>
        {bookable.map((service) => (
          <label
            key={service.id}
            className="vg-surface vg-surface--pad flex items-center gap-3 text-sm"
          >
            <input
              type="checkbox"
              checked={selected.includes(service.id)}
              onChange={(event) =>
                setSelected((current) =>
                  event.target.checked
                    ? [...current, service.id]
                    : current.filter((id) => id !== service.id),
                )
              }
            />
            <span className="flex-1">{service.name}</span>
            <span className="text-(--color-text-soft)">
              {minutesToTimeLabel(service.durationMin)}
            </span>
            <span className="font-bold">{formatToman(service.priceRial)}</span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={strings.walkIn.when} hint={strings.walkIn.whenHint}>
          {(props) => (
            <Input
              {...props}
              type="date"
              value={date}
              dir="ltr"
              onChange={(event) => setDate(event.target.value)}
            />
          )}
        </Field>
        <Field label={strings.walkIn.time}>
          {(props) => (
            <Input
              {...props}
              type="time"
              value={time}
              dir="ltr"
              onChange={(event) => setTime(event.target.value)}
            />
          )}
        </Field>
      </div>

      {chosen.length > 0 && (
        <p className="vg-money__row vg-money__row--total">
          <span>{strings.walkIn.total}</span>
          <span>
            {formatToman(totalRial)} · {minutesToTimeLabel(totalMin)}
          </span>
        </p>
      )}

      <p className="vg-field__hint">{strings.walkIn.noSilentSms}</p>

      {error && <Callout tone="negative">{error}</Callout>}

      <Button disabled={!ready} onClick={() => void submit()}>
        {strings.walkIn.submit}
      </Button>
    </Card>
  );
}

/** Now, rounded down to the minute, as an `HH:mm` a `<input type="time">` accepts. */
function minutesToApiTimeOfNow(): string {
  const minutes = tehranMinutesOfDay(new Date());
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}
