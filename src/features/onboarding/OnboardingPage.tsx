import { useState } from 'react';
import { useLocation } from 'wouter';
import { Input, Select, Textarea } from '@/components/Field';
import { Spinner } from '@/components/Spinner';
import { ErrorState } from '@/components/States';
import { useToast } from '@/components/Toast';
import { CheckIcon, CopyIcon, PlusIcon } from '@/components/icons';
import { ServiceForm } from '@/features/services/ServiceForm';
import { WeeklyHoursEditor } from '@/features/schedule/WeeklyHoursEditor';
import {
  DEFAULT_RANGE,
  emptyWeek,
  fromApi,
  toPayload,
  weekHasErrors,
  type WeekDraft,
} from '@/domain/week';
import {
  STEP_LABEL,
  STEP_ORDER,
  firstIncompleteStep,
  isStepComplete,
  nextStep,
  type OnboardingInput,
  type StepId,
} from '@/features/onboarding/onboardingModel';
import { markSetupSeen } from '@/features/onboarding/setupState';
import {
  checkUsername,
  createService,
  getWorkingHours,
  listServices,
  putWorkingHours,
  setUsername,
  updateMe,
} from '@/api/providers';
import { useSession } from '@/auth/session';
import { describeError, strings } from '@/lib/strings';
import { formatDuration, formatToman } from '@/domain/money';
import { CLIENTS_BASE_URL } from '@/lib/env';
import { useFetch } from '@/lib/useFetch';
import type { CreateServicePayload, ProviderCategory, Service } from '@/api/types';
import { Button } from '@/ui';

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

/** Starter services per category — pulled forward from the V2 idea in
 *  docs/roadmap-v2-marketplace.md because it costs one constant and removes a
 *  blank-form dead end at the moment a provider is least invested. */
const TEMPLATES: Record<ProviderCategory, { name: string; durationMin: number }[]> =
  {
    barber: [
      { name: 'اصلاح مو', durationMin: 30 },
      { name: 'اصلاح صورت', durationMin: 20 },
      { name: 'مو و صورت', durationMin: 45 },
    ],
    tattoo_artist: [
      { name: 'مشاوره طرح', durationMin: 30 },
      { name: 'تتو کوچک', durationMin: 60 },
      { name: 'تتو بزرگ', durationMin: 180 },
    ],
    makeup_artist: [
      { name: 'میکاپ روزانه', durationMin: 60 },
      { name: 'میکاپ عروس', durationMin: 180 },
    ],
    other: [],
  };

function defaultWeek(): WeekDraft {
  // Saturday–Thursday open, Friday closed — the ordinary Iranian working week.
  const draft = emptyWeek();
  for (const day of [6, 0, 1, 2, 3, 4]) {
    draft[day] = [{ ...DEFAULT_RANGE }];
  }
  return draft;
}

/**
 * Loads what the server already knows, then hands off to the wizard.
 *
 * Onboarding is a normal route, not a trap: every step can be skipped, work is
 * saved as each step completes, and returning resumes at the first thing still
 * missing. Nothing already stored is asked for twice.
 */
export function OnboardingPage() {
  const { provider } = useSession();
  // The SAME keys the services and schedule screens use, deliberately.
  // Onboarding and those screens read the same two endpoints, so sharing the
  // key means finishing onboarding leaves both already warm — and, more
  // importantly, that a service created here cannot leave a stale list behind
  // under a second key nobody thought to invalidate.
  const services = useFetch<Service[]>('providers/me/services', (signal) =>
    listServices(signal),
  );
  const hours = useFetch('providers/me/working-hours', (signal) =>
    getWorkingHours(signal),
  );

  if (!provider || services.loading || hours.loading) {
    return (
      <div className="grid min-h-[50dvh] place-items-center">
        <Spinner size={2} />
      </div>
    );
  }

  if (services.error ?? hours.error) {
    return (
      <div className="vg-panel">
        <ErrorState
          title="بارگذاری نشد"
          description={services.error ?? hours.error ?? undefined}
          onRetry={() => {
            services.refetch();
            hours.refetch();
          }}
        />
      </div>
    );
  }

  const input: OnboardingInput = {
    provider,
    services: services.data ?? [],
    workingHours: hours.data ?? [],
  };

  return (
    <Wizard
      // Remount when the resume point changes, so each step's local form state
      // is initialised from fresh server data rather than synced by an effect.
      key={firstIncompleteStep(input)}
      input={input}
      onServicesChanged={services.refetch}
      onHoursChanged={hours.refetch}
    />
  );
}

function Wizard({
  input,
  onServicesChanged,
  onHoursChanged,
}: {
  input: OnboardingInput;
  onServicesChanged: () => void;
  onHoursChanged: () => void;
}) {
  const { provider } = input;
  const { reloadProvider } = useSession();
  const toast = useToast();
  const [, navigate] = useLocation();

  const [step, setStep] = useState<StepId>(() => firstIncompleteStep(input));
  const [busy, setBusy] = useState(false);

  // Prefilled from what is already stored — a provider who skipped ahead and
  // came back sees their own answers, not an empty form.
  const [displayName, setDisplayName] = useState(provider.displayName ?? '');
  const [category, setCategory] = useState<ProviderCategory>(
    provider.category ?? 'barber',
  );
  const [bio, setBio] = useState(provider.bio ?? '');
  const [address, setAddress] = useState(provider.address ?? '');
  const [week, setWeek] = useState<WeekDraft>(() =>
    input.workingHours.some((day) => day.ranges.length > 0)
      ? fromApi(input.workingHours)
      : defaultWeek(),
  );

  function fail(cause: unknown) {
    toast.show(describeError(cause), 'error');
  }

  function goNext(from: StepId) {
    const next = nextStep(from);
    if (next) {
      setStep(next);
      return;
    }
    finish();
  }

  function finish() {
    // Records that the provider has been through setup, so the first-run
    // redirect never fires again even if they left things incomplete.
    markSetupSeen();
    navigate('/', { replace: true });
  }

  async function saveIdentity() {
    setBusy(true);
    try {
      await updateMe({ displayName: displayName.trim(), category });
      await reloadProvider();
      goNext('identity');
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  async function saveHours() {
    setBusy(true);
    try {
      await putWorkingHours(toPayload(week));
      await reloadProvider();
      onHoursChanged();
      goNext('hours');
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile() {
    setBusy(true);
    try {
      await updateMe({
        bio: bio.trim() || undefined,
        address: address.trim() || undefined,
      });
      await reloadProvider();
      finish();
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <StepBar current={step} input={input} onJump={setStep} />

      {step === 'identity' && (
        <StepCard
          title="با چه نامی شناخته می‌شوید؟"
          body="این نام بالای صفحه عمومی شما نمایش داده می‌شود."
          onSkip={() => goNext('identity')}
        >
          <Input
            label="نام نمایشی"
            placeholder="آرایشگاه رضا"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={120}
            autoFocus
            required
          />
          <Select
            label="دسته‌بندی"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as ProviderCategory)
            }
            options={(
              ['barber', 'tattoo_artist', 'makeup_artist', 'other'] as const
            ).map((value) => ({ value, label: strings.category[value] }))}
          />
          <Button
            block
            size="lg"
            busy={busy}
            disabled={displayName.trim() === ''}
            onClick={() => void saveIdentity()}
          >
            ذخیره و ادامه
          </Button>
        </StepCard>
      )}

      {step === 'username' && (
        <UsernameStep
          provider={provider}
          onDone={() => goNext('username')}
          onSkip={() => goNext('username')}
          onError={fail}
        />
      )}

      {step === 'services' && (
        <ServicesStep
          category={category}
          services={input.services}
          onChanged={onServicesChanged}
          onDone={() => goNext('services')}
          onSkip={() => goNext('services')}
          onError={fail}
        />
      )}

      {step === 'hours' && (
        <StepCard
          title="چه ساعت‌هایی کار می‌کنید؟"
          body="مشتری فقط در این بازه‌ها می‌تواند نوبت بگیرد. بعداً هم قابل تغییر است."
          onSkip={() => goNext('hours')}
        >
          <WeeklyHoursEditor draft={week} onChange={setWeek} />
          <Button
            block
            size="lg"
            busy={busy}
            disabled={weekHasErrors(week)}
            onClick={() => void saveHours()}
          >
            ذخیره و ادامه
          </Button>
        </StepCard>
      )}

      {step === 'profile' && (
        <StepCard
          title="چند نکته آخر"
          body="این‌ها اختیاری‌اند و هر وقت خواستید می‌توانید کاملشان کنید."
          onSkip={finish}
          skipLabel="بعداً — رفتن به پنل"
        >
          {!isStepComplete('username', input) ? null : (
            <PublicLink username={provider.username} />
          )}
          <Textarea
            label="درباره من"
            placeholder="چند خط درباره کارتان…"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            maxLength={2000}
            hint="اختیاری"
          />
          <Input
            label="آدرس"
            placeholder="تهران، خیابان…"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            maxLength={255}
            hint="اختیاری"
          />
          <Button
            block
            size="lg"
            busy={busy}
            onClick={() => void saveProfile()}
          >
            ذخیره و ورود به پنل
          </Button>
        </StepCard>
      )}
    </div>
  );
}

function StepBar({
  current,
  input,
  onJump,
}: {
  current: StepId;
  input: OnboardingInput;
  onJump: (step: StepId) => void;
}) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="مراحل راه‌اندازی">
      {STEP_ORDER.map((step) => {
        const done = isStepComplete(step, input);
        const active = step === current;
        return (
          <li key={step} className="flex flex-1 flex-col gap-1.5">
            {/* Every step is reachable at any time — the wizard is a guide,
                not a gate. */}
            <button
              type="button"
              onClick={() => onJump(step)}
              aria-current={active ? 'step' : undefined}
              aria-label={`${STEP_LABEL[step]}${done ? ' (انجام‌شده)' : ''}`}
              className="h-1 rounded-full transition-colors duration-(--duration-base)"
              style={{
                background: done
                  ? 'var(--color-success)'
                  : active
                    ? 'var(--color-accent)'
                    : 'var(--color-inactive-bg)',
              }}
            />
            <span
              className={`flex items-center gap-1 text-[0.6875rem] ${active ? 'font-bold text-(--color-accent)' : 'text-(--color-text-faint)'}`}
            >
              {done && (
                <span className="text-(--color-success)">
                  <CheckIcon width="0.8em" height="0.8em" />
                </span>
              )}
              {STEP_LABEL[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function StepCard({
  title,
  body,
  children,
  onSkip,
  skipLabel = 'بعداً',
}: {
  title: string;
  body: string;
  children: React.ReactNode;
  onSkip?: () => void;
  skipLabel?: string;
}) {
  return (
    <div className="vg-glass rounded-(--radius-lg) p-5 sm:p-6">
      <h1 className="text-xl">{title}</h1>
      <p className="mt-1.5 text-sm text-(--color-text-soft)">{body}</p>
      <div className="mt-5 flex flex-col gap-4">{children}</div>
      {onSkip && (
        <div className="mt-3 text-center">
          <Button variant="ghost" size="sm" onClick={onSkip}>
            {skipLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

function PublicLink({ username }: { username: string }) {
  const toast = useToast();
  const url = `${CLIENTS_BASE_URL.replace(/^https?:\/\//, '')}/${username}`;

  return (
    <div className="flex items-center gap-2 rounded-(--radius-md) bg-(--color-accent-wash) px-3 py-2.5">
      <code dir="ltr" className="min-w-0 flex-1 truncate text-sm font-bold">
        {url}
      </code>
      <Button
        size="sm"
        variant="ghost"
        icon={<CopyIcon />}
        onClick={() => {
          navigator.clipboard
            .writeText(`https://${url}`)
            .then(() => toast.show(strings.common.copied))
            .catch(() => toast.show('کپی نشد.', 'error'));
        }}
      >
        {strings.common.copy}
      </Button>
    </div>
  );
}

function UsernameStep({
  provider,
  onDone,
  onSkip,
  onError,
}: {
  provider: OnboardingInput['provider'];
  onDone: () => void;
  onSkip: () => void;
  onError: (cause: unknown) => void;
}) {
  const { reloadProvider } = useSession();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [availability, setAvailability] = useState<
    'idle' | 'checking' | 'free' | 'taken' | 'unknown'
  >('idle');

  const formatValid = USERNAME_PATTERN.test(value);

  async function check() {
    if (!formatValid) return;
    setAvailability('checking');
    try {
      const result = await checkUsername(value);
      setAvailability(result.available ? 'free' : 'taken');
    } catch {
      // B10 is not on the backend yet. Degrade to format-only validation
      // rather than blocking onboarding on an endpoint that may 404 — the
      // POST below still returns USERNAME_TAKEN authoritatively.
      setAvailability('unknown');
    }
  }

  async function claim() {
    setBusy(true);
    try {
      await setUsername(value);
      await reloadProvider();
      onDone();
    } catch (cause) {
      onError(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StepCard
      title="نشانی صفحه‌تان را انتخاب کنید"
      body="این همان لینکی است که به مشتری می‌دهید."
      onSkip={onSkip}
    >
      <Input
        label="نام کاربری"
        value={value}
        onChange={(event) => {
          setValue(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
          setAvailability('idle');
        }}
        onBlur={() => void check()}
        dir="ltr"
        placeholder="reza"
        maxLength={30}
        autoFocus
        error={
          value !== '' && !formatValid
            ? 'فقط حروف انگلیسی کوچک، عدد و زیرخط — بین ۳ تا ۳۰ نویسه.'
            : availability === 'taken'
              ? strings.errors.USERNAME_TAKEN
              : undefined
        }
        hint={
          formatValid ? `vaghty.com/${value}` : `فعلاً: ${provider.username}`
        }
        suffix={
          availability === 'checking' ? (
            <Spinner size={0.8} />
          ) : availability === 'free' ? (
            <span className="text-(--color-success)">
              <CheckIcon />
            </span>
          ) : undefined
        }
      />

      {/* Changeable later, but not free of consequence — the old link stops
          working the moment it changes, and providers put that link in an
          Instagram bio. */}
      <div className="rounded-(--radius-md) bg-(--color-accent-wash) px-3.5 py-3">
        <p className="text-xs text-(--color-text-soft)">
          این نشانی بعداً از تنظیمات قابل تغییر است، اما با هر تغییر، لینک قبلی
          دیگر کار نمی‌کند و ممکن است شخص دیگری آن را بگیرد.
        </p>
      </div>

      <Button
        block
        size="lg"
        busy={busy}
        disabled={!formatValid || availability === 'taken'}
        onClick={() => void claim()}
      >
        ذخیره و ادامه
      </Button>
    </StepCard>
  );
}

function ServicesStep({
  category,
  services,
  onChanged,
  onDone,
  onSkip,
  onError,
}: {
  category: ProviderCategory;
  services: Service[];
  onChanged: () => void;
  onDone: () => void;
  onSkip: () => void;
  onError: (cause: unknown) => void;
}) {
  const [adding, setAdding] = useState<{ name?: string; durationMin?: number } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);

  const active = services.filter((service) => service.active);
  const templates = TEMPLATES[category];

  async function add(payload: CreateServicePayload) {
    setSaving(true);
    try {
      await createService(payload);
      setAdding(null);
      onChanged();
    } catch (cause) {
      onError(cause);
    } finally {
      setSaving(false);
    }
  }

  return (
    <StepCard
      title="چه خدماتی ارائه می‌دهید؟"
      body="تا وقتی حداقل یک خدمت نداشته باشید، مشتری نمی‌تواند نوبت بگیرد."
      onSkip={onSkip}
    >
      {active.length > 0 && (
        <ul className="flex flex-col gap-2">
          {active.map((service) => (
            <li
              key={service.id}
              className="flex items-center justify-between gap-3 rounded-(--radius-md) bg-(--color-surface-sunken) px-3 py-2.5"
            >
              <span className="text-sm font-bold">{service.name}</span>
              <span className="vg-num text-xs text-(--color-text-soft)">
                {formatDuration(service.durationMin)} ·{' '}
                {service.priceRial === 0
                  ? 'رایگان'
                  : formatToman(service.priceRial)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {templates.length > 0 && (
        <div>
          <p className="mb-2 text-xs text-(--color-text-soft)">
            پیشنهاد سریع — روی هرکدام بزنید تا با قیمت خودتان اضافه شود:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((template) => (
              <button
                key={template.name}
                type="button"
                onClick={() => setAdding(template)}
                className="rounded-full border border-(--color-border) px-3 py-1.5 text-sm transition-colors duration-(--duration-fast) hover:border-(--color-accent) hover:text-(--color-accent)"
              >
                {template.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <Button
        variant="secondary"
        block
        icon={<PlusIcon />}
        onClick={() => setAdding({})}
      >
        افزودن خدمت
      </Button>

      <Button block size="lg" disabled={active.length === 0} onClick={onDone}>
        ادامه
      </Button>

      {adding && (
        <ServiceForm
          open
          service={null}
          prefill={adding}
          saving={saving}
          onSubmit={(payload) => void add(payload)}
          onClose={() => setAdding(null)}
        />
      )}
    </StepCard>
  );
}
