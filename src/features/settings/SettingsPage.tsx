import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card, CardTitle } from '@/components/Card';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Input } from '@/components/Field';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Spinner } from '@/components/Spinner';
import { useToast } from '@/components/Toast';
import { CheckIcon, CopyIcon, LogoutIcon } from '@/components/icons';
import { checkUsername, setUsername } from '@/api/providers';
import { useSession } from '@/auth/session';
import { clearSetupSeen } from '@/features/onboarding/setupState';
import { CalendarSyncCard } from '@/features/settings/CalendarSyncCard';
import { setMode, useTheme, type ThemeMode } from '@/lib/theme';
import { describeError, strings } from '@/lib/strings';
import { formatPhone } from '@/lib/format';
import { CLIENTS_BASE_URL } from '@/lib/env';
// Function-only import: the guide itself lives in the PWA chunk, so linking to
// it from here costs a few bytes rather than pulling the sheet into this page.
import { openInstallGuide } from '@/pwa/guideBus';

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

export function SettingsPage() {
  const { provider, signOut } = useSession();
  const { mode } = useTheme();
  const toast = useToast();
  const [confirmLogout, setConfirmLogout] = useState(false);

  if (!provider) return null;

  const publicUrl = `${CLIENTS_BASE_URL}/${provider.username}`;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1>{strings.nav.settings}</h1>
      </header>

      <Card>
        <CardTitle>حساب</CardTitle>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-(--color-text-soft)">نام نمایشی</dt>
            <dd className="font-bold">{provider.displayName ?? '—'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-(--color-text-soft)">شماره موبایل</dt>
            <dd className="vg-num font-bold">{formatPhone(provider.phone)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-(--color-text-soft)">دسته‌بندی</dt>
            <dd className="font-bold">
              {provider.category ? strings.category[provider.category] : '—'}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-(--color-text-faint)">
          شماره موبایل قابل تغییر نیست — حساب شما با همین شماره شناخته می‌شود.
        </p>
      </Card>

      <UsernameCard
        current={provider.username}
        publicUrl={publicUrl}
        onCopy={() => {
          navigator.clipboard
            .writeText(publicUrl)
            .then(() => toast.show(strings.common.copied))
            .catch(() => toast.show('کپی نشد.', 'error'));
        }}
      />

      <CalendarSyncCard />

      <Card>
        <CardTitle>پوسته</CardTitle>
        <SegmentedControl<ThemeMode>
          ariaLabel="پوسته"
          value={mode}
          onChange={setMode}
          segments={[
            { value: 'light', label: 'روشن' },
            { value: 'dark', label: 'تیره' },
            { value: 'system', label: 'سیستم' },
          ]}
        />
      </Card>

      <Card>
        <CardTitle>راه‌اندازی</CardTitle>
        <p className="text-sm text-(--color-text-soft)">
          می‌توانید مراحل راه‌اندازی را دوباره از ابتدا مرور کنید.
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => {
            clearSetupSeen();
            window.location.assign('/onboarding');
          }}
        >
          مرور مراحل راه‌اندازی
        </Button>
      </Card>

      {/* The permanent route back to the install guide. Without it, a provider
          who dismissed the banner — or who never saw one because they are in an
          in-app browser that cannot install — has no way to reach the
          instructions. */}
      <Card>
        <CardTitle>نصب روی گوشی</CardTitle>
        <p className="text-sm text-(--color-text-soft)">
          پنل را به صفحهٔ اصلی گوشی اضافه کنید تا سریع‌تر باز شود و با اینترنت
          ضعیف هم کار کند.
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={openInstallGuide}
        >
          {strings.pwa.guideOpen}
        </Button>
      </Card>

      <Card>
        <CardTitle>خروج</CardTitle>
        <p className="text-sm text-(--color-text-soft)">
          از این دستگاه خارج می‌شوید. برای ورود دوباره به کد پیامکی نیاز دارید.
        </p>
        <Button
          variant="danger"
          icon={<LogoutIcon />}
          className="mt-3"
          onClick={() => setConfirmLogout(true)}
        >
          {strings.auth.logout}
        </Button>
      </Card>

      <ConfirmDialog
        open={confirmLogout}
        title={strings.auth.logout}
        description={strings.auth.logoutConfirm}
        confirmLabel={strings.auth.logout}
        destructive
        onConfirm={() => {
          setConfirmLogout(false);
          signOut();
        }}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}

function UsernameCard({
  current,
  publicUrl,
  onCopy,
}: {
  current: string;
  publicUrl: string;
  onCopy: () => void;
}) {
  const { reloadProvider } = useSession();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const [availability, setAvailability] = useState<
    'idle' | 'checking' | 'free' | 'taken' | 'unknown'
  >('idle');
  const [confirming, setConfirming] = useState(false);

  const formatValid = USERNAME_PATTERN.test(value);
  const changed = value !== current;

  async function check() {
    if (!formatValid || !changed) return;
    setAvailability('checking');
    try {
      const result = await checkUsername(value);
      setAvailability(result.available ? 'free' : 'taken');
    } catch {
      // B10 is not on the backend yet — the POST below is still authoritative.
      setAvailability('unknown');
    }
  }

  async function save() {
    setBusy(true);
    try {
      await setUsername(value);
      await reloadProvider();
      setEditing(false);
      setConfirming(false);
      toast.show('نشانی صفحه شما تغییر کرد.');
    } catch (cause) {
      toast.show(describeError(cause), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardTitle
        action={
          !editing && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setValue(current);
                setEditing(true);
              }}
            >
              {strings.common.edit}
            </Button>
          )
        }
      >
        نشانی صفحه عمومی
      </CardTitle>

      {!editing ? (
        <div className="flex items-center gap-2 rounded-(--radius-md) bg-(--color-accent-wash) px-3 py-2.5">
          <code dir="ltr" className="min-w-0 flex-1 truncate text-sm font-bold">
            {publicUrl.replace(/^https?:\/\//, '')}
          </code>
          <Button size="sm" variant="ghost" icon={<CopyIcon />} onClick={onCopy}>
            {strings.common.copy}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Input
            label="نام کاربری"
            value={value}
            onChange={(event) => {
              setValue(
                event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
              );
              setAvailability('idle');
            }}
            onBlur={() => void check()}
            dir="ltr"
            maxLength={30}
            autoFocus
            error={
              value !== '' && !formatValid
                ? 'فقط حروف انگلیسی کوچک، عدد و زیرخط — بین ۳ تا ۳۰ نویسه.'
                : availability === 'taken'
                  ? strings.errors.USERNAME_TAKEN
                  : undefined
            }
            hint={formatValid ? `vaghty.com/${value}` : undefined}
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
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={!formatValid || !changed || availability === 'taken'}
              onClick={() => setConfirming(true)}
            >
              {strings.common.save}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEditing(false);
                setValue(current);
              }}
            >
              {strings.common.cancel}
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title="تغییر نشانی صفحه"
        description={
          <>
            نشانی شما از <code dir="ltr">vaghty.com/{current}</code> به{' '}
            <code dir="ltr">vaghty.com/{value}</code> تغییر می‌کند.
            <br />
            <br />
            هر لینکی که تا امروز با مشتری‌ها به اشتراک گذاشته‌اید — در بیوی
            اینستاگرام، واتساپ یا هر جای دیگر — دیگر کار نخواهد کرد، و ممکن است
            شخص دیگری نشانی قبلی شما را بگیرد. بعد از تغییر، لینک جدید را همه‌جا
            به‌روز کنید.
          </>
        }
        confirmLabel="تغییر بده"
        destructive
        loading={busy}
        onConfirm={() => void save()}
        onCancel={() => setConfirming(false)}
      />
    </Card>
  );
}
