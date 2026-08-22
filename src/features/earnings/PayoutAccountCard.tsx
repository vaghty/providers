import { useState } from 'react';
import {
  getPayoutAccount,
  registerPayoutAccount,
  verifyPayoutAccount,
} from '@/api/money';
import { ApiError } from '@/api/errors';
import { mutate, useResource } from '@/application/resource';
import type { PayoutAccountResponse } from '@/api/types';
import { Button, Callout, Card, CardTitle, Field, Input, Tag } from '@/ui';
import { Skeleton } from '@/components/Skeleton';
import { useToast } from '@/components/Toast';
import { faDigits, toLatinDigits } from '@/domain/money';
import { errorMessage, strings } from '@/lib/strings';

const KEY = '/providers/me/payout-account';

/**
 * Iranian IBAN: `IR` followed by 24 digits.
 *
 * Checked client-side only to catch a typo before a network round trip — the
 * server validates the checksum and the gateway confirms the account actually
 * belongs to the national code given. A format check here is a courtesy, not
 * a security boundary, and it deliberately does not try to reimplement the
 * mod-97 check: a second implementation of a checksum is a second thing that
 * can be wrong.
 */
function ibanLooksValid(raw: string): boolean {
  return /^IR\d{24}$/.test(raw.replace(/\s+/g, '').toUpperCase());
}

/** Groups the IBAN into fours so a 26-character string can be read back. */
function formatIban(iban: string): string {
  return faDigits(iban.replace(/(.{4})/g, '$1 ').trim());
}

/**
 * Where the money goes.
 *
 * ── WHY THIS IS ON THE EARNINGS SCREEN AND NOT IN SETTINGS ────────────────
 *
 * A missing or unverified bank account is the single reason a payout does not
 * happen, and the moment a provider cares about it is the moment they are
 * looking at a balance they cannot withdraw. Putting it three taps away in
 * Settings means the answer to "why haven't I been paid" is somewhere other
 * than the screen asking the question.
 */
export function PayoutAccountCard() {
  const toast = useToast();
  const account = useResource<PayoutAccountResponse | null>(
    KEY,
    () => getPayoutAccount(),
    { staleMs: 60_000 },
  );

  const [iban, setIban] = useState('');
  const [nationalCode, setNationalCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    // Latin digits: the input is Persian-friendly, the API is not.
    const normalisedIban = toLatinDigits(iban).replace(/\s+/g, '').toUpperCase();
    const normalisedCode = toLatinDigits(nationalCode).replace(/\D/g, '');

    if (!ibanLooksValid(normalisedIban)) {
      setError(strings.money.ibanHint);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await registerPayoutAccount({
        iban: normalisedIban,
        nationalCode: normalisedCode,
      });
      mutate(KEY);
      toast.show(strings.money.accountSaved);
      setIban('');
      setNationalCode('');
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
    } finally {
      setSaving(false);
    }
  }

  async function handleVerify() {
    setVerifying(true);
    setError(null);
    try {
      await verifyPayoutAccount();
      mutate(KEY);
      toast.show(strings.money.accountVerifiedToast);
    } catch (err) {
      setError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
    } finally {
      setVerifying(false);
    }
  }

  if (account.isLoading && !account.data) {
    return (
      <Card>
        <CardTitle>{strings.money.accountTitle}</CardTitle>
        <Skeleton className="h-24 w-full rounded-(--radius-md)" />
      </Card>
    );
  }

  const registered = account.data ?? null;

  return (
    <Card>
      <CardTitle
        action={
          registered?.verifiedAt ? (
            <Tag tone="positive">{strings.money.accountVerified}</Tag>
          ) : null
        }
      >
        {strings.money.accountTitle}
      </CardTitle>

      {registered ? (
        <div className="flex flex-col gap-3">
          <dl className="flex flex-col gap-1 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-(--color-text-soft)">
                {strings.money.ibanLabel}
              </dt>
              {/* dir=ltr: an IBAN is a Latin-prefixed number and reads
                  left-to-right even inside an RTL page. */}
              <dd dir="ltr" className="vg-num">
                {formatIban(registered.iban)}
              </dd>
            </div>
            {registered.ownerName && (
              <div className="flex justify-between gap-3">
                <dt className="text-(--color-text-soft)">
                  {strings.money.accountOwner}
                </dt>
                <dd>{registered.ownerName}</dd>
              </div>
            )}
            {registered.bankName && (
              <div className="flex justify-between gap-3">
                <dt className="text-(--color-text-soft)">
                  {strings.money.accountBank}
                </dt>
                <dd>{registered.bankName}</dd>
              </div>
            )}
          </dl>

          {!registered.verifiedAt && (
            <>
              <Callout tone="negative" title={strings.money.accountUnverified}>
                {registered.verificationError ?? strings.money.ibanHint}
              </Callout>
              <Button busy={verifying} onClick={() => void handleVerify()}>
                {verifying
                  ? strings.money.accountVerifying
                  : strings.money.accountVerify}
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Callout>{strings.money.accountNone}</Callout>

          <Field
            label={strings.money.ibanLabel}
            hint={strings.money.ibanHint}
            error={error ?? undefined}
          >
            {(props) => (
              <Input
                {...props}
                // inputMode text, not numeric: the value starts with "IR".
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                placeholder={strings.money.ibanPlaceholder}
                value={iban}
                onChange={(event) => setIban(event.target.value)}
              />
            )}
          </Field>

          <Field
            label={strings.money.nationalCodeLabel}
            hint={strings.money.nationalCodeHint}
          >
            {(props) => (
              <Input
                {...props}
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                placeholder={strings.money.nationalCodePlaceholder}
                value={nationalCode}
                onChange={(event) => setNationalCode(event.target.value)}
              />
            )}
          </Field>

          <Button busy={saving} onClick={() => void handleSave()}>
            {strings.money.accountSave}
          </Button>
        </div>
      )}
    </Card>
  );
}
