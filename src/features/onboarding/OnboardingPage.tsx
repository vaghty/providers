import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Input, Select, Textarea } from '@/components/Field';
import { Spinner } from '@/components/Spinner';
import { useToast } from '@/components/Toast';
import { CheckIcon, CopyIcon, PlusIcon } from '@/components/icons';
import { ServiceForm } from '@/features/services/ServiceForm';
import { WeeklyHoursEditor } from '@/features/schedule/WeeklyHoursEditor';
import {
  DEFAULT_RANGE,
  emptyWeek,
  toPayload,
  weekHasErrors,
  type WeekDraft,
} from '@/features/schedule/weekModel';
import {
  checkUsername,
  createService,
  listServices,
  putWorkingHours,
  setUsername,
  updateMe,
} from '@/api/providers';
import { useSession } from '@/auth/session';
import { describeError, strings } from '@/lib/strings';
import { formatDuration, formatToman } from '@/lib/format';
import { CLIENTS_BASE_URL } from '@/lib/env';
import { useFetch } from '@/lib/useFetch';
import type { CreateServicePayload, ProviderCategory, Service } from '@/api/types';

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

const STEPS = ['شما', 'نشانی', 'خدمات', 'ساعات', 'آماده'] as const;

/** Starter services per category — pulled forward from the V2 idea in
 *  docs/roadmap-v2-marketplace.md because it costs one constant and removes a
 *  blank-form dead end at the exact moment a provider is least invested. */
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

export function OnboardingPage() {
  const { provider, reloadProvider } = useSession();
  const toast = useToast();
  const [, navigate] = useLocation();

  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);

  const [displayName, setDisplayName] = useState(provider?.displayName ?? '');
  const [category, setCategory] = useState<ProviderCategory>(
    provider?.category ?? 'barber',
  );
  const [bio, setBio] = useState(provider?.bio ?? '');
  const [address, setAddress] = useState(provider?.address ?? '');
  const [week, setWeek] = useState<WeekDraft>(defaultWeek());

  function fail(cause: unknown) {
    toast.show(describeError(cause), 'error');
  }

  async function saveIdentity() {
    setBusy(true);
    try {
      await updateMe({ displayName: displayName.trim(), category });
      await reloadProvider();
      setStep(1);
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
      setStep(4);
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    setBusy(true);
    try {
      if (bio.trim() || address.trim()) {
        await updateMe({
          bio: bio.trim() || undefined,
          address: address.trim() || undefined,
        });
      }
      await reloadProvider();
      navigate('/', { replace: true });
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <ol className="flex items-center gap-1.5" aria-label="مراحل راه‌اندازی">
        {STEPS.map((label, index) => (
          <li key={label} className="flex flex-1 flex-col gap-1.5">
            <span
              aria-current={index === step ? 'step' : undefined}
              className="h-1 rounded-full transition-colors duration-(--duration-base)"
              style={{
                background:
                  index <= step
                    ? 'var(--color-accent)'
                    : 'var(--color-inactive-bg)',
              }}
            />
            <span
              className={`text-[0.6875rem] ${index === step ? 'font-bold text-(--color-accent)' : 'text-(--color-text-faint)'}`}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <StepCard
          title="با چه نامی شناخته می‌شوید؟"
          body="این نام بالای صفحه عمومی شما نمایش داده می‌شود."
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
            loading={busy}
            disabled={displayName.trim() === ''}
            onClick={() => void saveIdentity()}
          >
            ادامه
          </Button>
        </StepCard>
      )}

      {step === 1 && (
        <UsernameStep
          currentUsername={provider?.username ?? ''}
          onDone={() => setStep(2)}
          onError={fail}
        />
      )}

      {step === 2 && (
        <ServicesStep
          category={category}
          onDone={() => setStep(3)}
          onError={fail}
        />
      )}

      {step === 3 && (
        <StepCard
          title="چه ساعت‌هایی کار می‌کنید؟"
          body="مشتری فقط در این بازه‌ها می‌تواند نوبت بگیرد. بعداً هم قابل تغییر است."
        >
          <WeeklyHoursEditor draft={week} onChange={setWeek} />
          <Button
            block
            size="lg"
            loading={busy}
            disabled={weekHasErrors(week)}
            onClick={() => void saveHours()}
          >
            ادامه
          </Button>
        </StepCard>
      )}

      {step === 4 && (
        <StepCard
          title="آماده‌اید"
          body="این لینک شماست. آن را در بیوی اینستاگرام یا واتساپ بگذارید تا مشتری‌ها نوبت بگیرند."
        >
          <PublicLink username={provider?.username ?? ''} />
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
          <Button block size="lg" loading={busy} onClick={() => void finish()}>
            ورود به پنل
          </Button>
        </StepCard>
      )}
    </div>
  );
}

function StepCard({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="vg-glass rounded-(--radius-lg) p-5 sm:p-6">
      <h1 className="text-xl">{title}</h1>
      <p className="mt-1.5 text-sm text-(--color-text-soft)">{body}</p>
      <div className="mt-5 flex flex-col gap-4">{children}</div>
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
  currentUsername,
  onDone,
  onError,
}: {
  currentUsername: string;
  onDone: () => void;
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
        required
        error={
          value !== '' && !formatValid
            ? 'فقط حروف انگلیسی کوچک، عدد و زیرخط — بین ۳ تا ۳۰ نویسه.'
            : availability === 'taken'
              ? strings.errors.USERNAME_TAKEN
              : undefined
        }
        hint={
          formatValid ? `vaghty.com/${value}` : `فعلاً: ${currentUsername}`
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

      {/* The heaviest warning in the app: this is the one irreversible
          decision a provider makes, and the backend enforces it. */}
      <div className="rounded-(--radius-md) border border-(--color-held) bg-(--color-held-bg) px-3.5 py-3">
        <p className="text-sm font-bold text-(--color-held)">
          این انتخاب قابل تغییر نیست
        </p>
        <p className="mt-1 text-xs text-(--color-text-soft)">
          پس از ثبت، نام کاربری شما دیگر عوض نمی‌شود. با دقت انتخاب کنید.
        </p>
      </div>

      <Button
        block
        size="lg"
        loading={busy}
        disabled={!formatValid || availability === 'taken'}
        onClick={() => void claim()}
      >
        ثبت نهایی نام کاربری
      </Button>
    </StepCard>
  );
}

function ServicesStep({
  category,
  onDone,
  onError,
}: {
  category: ProviderCategory;
  onDone: () => void;
  onError: (cause: unknown) => void;
}) {
  const state = useFetch<Service[]>((signal) => listServices(signal));
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const services = (state.data ?? []).filter((s) => s.active);
  const templates = TEMPLATES[category];

  async function add(payload: CreateServicePayload) {
    setSaving(true);
    try {
      await createService(payload);
      setAdding(false);
      state.refetch();
    } catch (cause) {
      onError(cause);
    } finally {
      setSaving(false);
    }
  }

  return (
    <StepCard
      title="چه خدماتی ارائه می‌دهید؟"
      body="حداقل یک خدمت لازم است تا مشتری بتواند نوبت بگیرد."
    >
      {services.length > 0 && (
        <ul className="flex flex-col gap-2">
          {services.map((service) => (
            <li
              key={service.id}
              className="flex items-center justify-between gap-3 rounded-(--radius-md) bg-(--color-surface-sunken) px-3 py-2.5"
            >
              <span className="text-sm font-bold">{service.name}</span>
              <span className="vg-num text-xs text-(--color-text-soft)">
                {formatDuration(service.durationMin)} ·{' '}
                {formatToman(service.priceRial)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {services.length === 0 && templates.length > 0 && (
        <div>
          <p className="mb-2 text-xs text-(--color-text-soft)">
            پیشنهاد سریع — روی هرکدام بزنید تا با قیمت خودتان اضافه شود:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((template) => (
              <button
                key={template.name}
                type="button"
                onClick={() => setAdding(true)}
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
        onClick={() => setAdding(true)}
      >
        افزودن خدمت
      </Button>

      <Button
        block
        size="lg"
        disabled={services.length === 0}
        onClick={onDone}
      >
        ادامه
      </Button>

      {adding && (
        <ServiceForm
          open
          service={null}
          saving={saving}
          onSubmit={(payload) => void add(payload)}
          onClose={() => setAdding(false)}
        />
      )}
    </StepCard>
  );
}
