import { useState } from 'react';
import { mutate, useResource } from '@/application/resource';
import {
  cancelSubscription,
  getCredits,
  getSubscription,
  listPlans,
  subscribe,
} from '@/api/providers';
import { ApiError } from '@/api/errors';
import { formatToman } from '@/domain/money';
import { jalaliFullDate, tehranDateOf } from '@/domain/time';
import { describeError, strings } from '@/lib/strings';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { Button, Card, CardTitle, Stat, StatGrid, Tag } from '@/ui';
import type {
  CreditBalances,
  Subscription,
  SubscriptionPlan,
  SubscriptionPlans,
} from '@/api/types';

const FA = new Intl.NumberFormat('fa-IR');

/**
 * Plan and credits (D8-T07).
 *
 * ── THE FLAG IS THE SERVER'S, NOT THE BUILD'S ─────────────────────────────
 *
 * The master plan asks for these screens "behind FEATURE_* flags so flipping
 * a flag needs no release". A build-time `VITE_FEATURE_SUBSCRIPTIONS` would
 * do the opposite: flipping it IS a release, because the value is baked into
 * the bundle at compile time and every provider's cached app keeps the old
 * answer until they update.
 *
 * The server already models this properly — the flagged subscription routes
 * answer **501 FEATURE_DISABLED** while the engine is off, because "built but
 * not switched on here" is a different fact from "no such endpoint". So the
 * flag is read at runtime, from the response, and switching it on is one
 * environment variable on the API with nothing to rebuild or redeploy here.
 *
 * The state is read from `plans`, NOT from `current`. Verified against the
 * running API: `GET /providers/me/subscription` answers 200 with
 * `planCode: 'free'` even while the engine is off — every provider has a plan
 * and free is the true answer either way — so a client that inferred the flag
 * from that route would conclude the feature is live and then offer a plan
 * list it cannot fetch.
 *
 * ── 501 IS A STATE, NOT AN ERROR ──────────────────────────────────────────
 *
 * Rendered as «این بخش هنوز فعال نیست» rather than as a red failure. A
 * provider who sees an error where a feature should be assumes the panel is
 * broken and calls support; one who is told the feature is not switched on
 * yet has been told the truth.
 *
 * ── CREDITS ARE NOT BEHIND THE FLAG ───────────────────────────────────────
 *
 * `GET /providers/me/credits` is not flagged on the server, because credits
 * can be granted by an admin or bought outright and a free-plan provider can
 * hold a real balance. So the credits card renders regardless — hiding a
 * balance that exists is hiding money.
 */
export function SubscriptionPage() {
  const subscription = useResource<Subscription>('subscription', () =>
    getSubscription(),
  );
  const plans = useResource<SubscriptionPlans>('subscription:plans', () =>
    listPlans(),
  );
  const credits = useResource<CreditBalances>('credits', () => getCredits());

  const disabled =
    isFeatureDisabled(subscription.error) || isFeatureDisabled(plans.error);

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1>{strings.nav.subscription}</h1>
        <p className="mt-1 text-sm text-(--color-text-soft)">
          {strings.subscription.subtitle}
        </p>
      </header>

      {disabled ? (
        <Card>
          <CardTitle>{strings.subscription.title}</CardTitle>
          <p className="text-sm text-(--color-text-soft)">
            {strings.subscription.featureOff}
          </p>
        </Card>
      ) : (
        <>
          <CurrentPlanCard
            subscription={subscription.data ?? null}
            loading={subscription.isLoading}
            error={subscription.error}
          />
          <PlansCard
            plans={plans.data?.plans ?? []}
            currentCode={subscription.data?.planCode ?? null}
            loading={plans.isLoading}
            error={plans.error}
          />
        </>
      )}

      <Card>
        <CardTitle>{strings.subscription.creditsTitle}</CardTitle>
        <p className="text-sm text-(--color-text-soft)">
          {strings.subscription.creditsHint}
        </p>
        {credits.isLoading && (
          <p className="text-sm text-(--color-text-soft)" aria-busy="true">
            {strings.common.loading}
          </p>
        )}
        {Boolean(credits.error) && !credits.isLoading && (
          <p className="text-sm text-(--color-danger)" role="alert">
            {describeError(credits.error)}
          </p>
        )}
        {credits.data && (
          <StatGrid>
            <Stat
              label={strings.subscription.smsCredits}
              value={FA.format(credits.data.sms)}
            />
            <Stat
              label={strings.subscription.visibilityCredits}
              value={FA.format(credits.data.visibility)}
            />
          </StatGrid>
        )}
      </Card>
    </div>
  );
}

function CurrentPlanCard({
  subscription,
  loading,
  error,
}: {
  subscription: Subscription | null;
  loading: boolean;
  error: unknown;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function stopRenewal(): Promise<void> {
    setBusy(true);
    try {
      await cancelSubscription();
      mutate('subscription');
      toast.show(strings.subscription.cancelled);
    } catch (caught) {
      toast.show(describeError(caught), 'error');
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <Card>
      <CardTitle>{strings.subscription.currentTitle}</CardTitle>

      {loading && (
        <p className="text-sm text-(--color-text-soft)" aria-busy="true">
          {strings.common.loading}
        </p>
      )}
      {Boolean(error) && !loading && (
        <p className="text-sm text-(--color-danger)" role="alert">
          {describeError(error)}
        </p>
      )}

      {subscription && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold">
              {strings.subscription.planName[subscription.planCode]}
            </span>
            {subscription.status && (
              <Tag>{strings.subscription.status[subscription.status]}</Tag>
            )}
            {/* Never colour alone, and never a bare date: «تا ۱۴۰۵/۰۶/۰۱»
                means something different when auto-renewal is off, and that
                is exactly the case a provider needs to notice. */}
            {!subscription.autoRenew && subscription.periodEnd && (
              <Tag tone="negative">{strings.subscription.renewalOff}</Tag>
            )}
          </div>

          {subscription.periodEnd && (
            <p className="text-sm text-(--color-text-soft)">
              {subscription.autoRenew
                ? strings.subscription.renewsOn(
                    periodEndLabel(subscription.periodEnd),
                  )
                : strings.subscription.endsOn(
                    periodEndLabel(subscription.periodEnd),
                  )}
            </p>
          )}

          {subscription.autoRenew && (
            <div className="flex justify-end">
              <Button variant="ghost" onClick={() => setConfirming(true)}>
                {strings.subscription.cancel}
              </Button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={confirming}
        title={strings.subscription.cancelTitle}
        description={strings.subscription.cancelBody}
        confirmLabel={strings.subscription.cancelConfirm}
        busy={busy}
        onConfirm={() => void stopRenewal()}
        onCancel={() => setConfirming(false)}
      />
    </Card>
  );
}

function PlansCard({
  plans,
  currentCode,
  loading,
  error,
}: {
  plans: SubscriptionPlan[];
  currentCode: string | null;
  loading: boolean;
  error: unknown;
}) {
  const toast = useToast();
  const [pending, setPending] = useState<SubscriptionPlan | null>(null);
  const [busy, setBusy] = useState(false);

  async function move(plan: SubscriptionPlan): Promise<void> {
    setBusy(true);
    try {
      await subscribe(plan.code);
      mutate('subscription');
      // A plan grants credits at the start of the period, so the balances
      // above are stale the moment this succeeds.
      mutate('credits');
      toast.show(strings.subscription.subscribed);
    } catch (caught) {
      toast.show(describeError(caught), 'error');
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  return (
    <Card>
      <CardTitle>{strings.subscription.plansTitle}</CardTitle>

      {loading && (
        <p className="text-sm text-(--color-text-soft)" aria-busy="true">
          {strings.common.loading}
        </p>
      )}
      {Boolean(error) && !loading && (
        <p className="text-sm text-(--color-danger)" role="alert">
          {describeError(error)}
        </p>
      )}
      {!loading && !error && plans.length === 0 && (
        <p className="text-sm text-(--color-text-soft)">
          {strings.subscription.plansEmpty}
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {plans.map((plan) => (
          <li key={plan.code} className="vg-panel flex flex-col gap-1 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-bold">{plan.nameFa}</span>
              <span className="vg-num text-sm">
                {plan.monthlyPriceRial === 0
                  ? strings.subscription.free
                  : strings.subscription.perMonth(
                      formatToman(plan.monthlyPriceRial),
                    )}
              </span>
            </div>
            <p className="text-xs text-(--color-text-soft)">
              {strings.subscription.included(
                FA.format(plan.smsCreditsPerPeriod),
                FA.format(plan.visibilityCreditsPerPeriod),
              )}
            </p>
            <div className="flex justify-end">
              {plan.code === currentCode ? (
                <Tag tone="positive">{strings.subscription.currentPlan}</Tag>
              ) : (
                <Button variant="secondary" onClick={() => setPending(plan)}>
                  {strings.subscription.choose}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={pending !== null}
        title={strings.subscription.confirmTitle}
        // The charge is the point of the confirmation: the first period is
        // taken from the wallet immediately, and a provider who did not
        // expect that reads it as the platform helping itself.
        description={
          pending
            ? strings.subscription.confirmBody(
                pending.nameFa,
                pending.monthlyPriceRial === 0
                  ? strings.subscription.free
                  : formatToman(pending.monthlyPriceRial),
              )
            : ''
        }
        confirmLabel={strings.subscription.choose}
        busy={busy}
        onConfirm={() => {
          if (pending) void move(pending);
        }}
        onCancel={() => setPending(null)}
      />
    </Card>
  );
}

/**
 * An ISO instant as the Jalali day it falls on in Tehran.
 *
 * `iso.slice(0, 10)` would render the UTC day, which for anything between
 * 20:30 and midnight Tehran is the day before — and a period end shown a day
 * early is a provider who thinks they lost a day they paid for.
 */
function periodEndLabel(iso: string): string {
  return jalaliFullDate(tehranDateOf(new Date(iso)));
}

/**
 * Is this the server saying "switched off here" rather than "broken"?
 *
 * A 501 with this code is the only way the app learns the feature's state,
 * and it must not be confused with a 500 or a network failure — those are
 * errors a provider should see as errors.
 */
function isFeatureDisabled(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'FEATURE_DISABLED';
}
