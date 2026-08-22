import { useState } from 'react';
import { SystemGallery } from '@/dev/SystemGallery';
import { setMode, useTheme } from '@/lib/theme';
import { formatToman, formatDuration, formatDelta } from '@/domain/money';
import { jalaliDayLabel, jalaliFullDate, todayInTehran } from '@/domain/time';
import { Input, Select, Textarea, Toggle } from '@/components/Field';
import { MoneyInput } from '@/components/MoneyInput';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Sheet } from '@/components/Sheet';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatusChip } from '@/components/StatusChip';
import { EmptyState, ErrorState } from '@/components/States';
import { useToast } from '@/components/Toast';
import { CalendarIcon, PlusIcon, ScissorsIcon } from '@/components/icons';
import { Button } from '@/ui';
import {
  BRAND_GLYPH_LABELS,
  BRAND_GLYPH_SHAPES,
} from '@/components/brandGlyphs';

/**
 * DEV-only surface at /dev/gallery. Its job is to make the token system
 * falsifiable: every swatch, both themes, side by side, so a contrast
 * regression is visible rather than theoretical.
 */

const SEMANTIC_GROUPS: { title: string; tokens: string[] }[] = [
  {
    title: 'سطح‌ها',
    tokens: [
      '--color-bg',
      '--color-bg-deep',
      '--color-surface',
      '--color-surface-sunken',
      '--color-surface-hover',
    ],
  },
  {
    title: 'تأکید',
    tokens: [
      '--color-accent',
      '--color-accent-hover',
      '--color-accent-bright',
      '--color-accent-wash',
      '--color-glyph-soft',
    ],
  },
  {
    title: 'متن',
    tokens: ['--color-text', '--color-text-soft', '--color-text-faint'],
  },
  {
    title: 'وضعیت',
    tokens: [
      '--color-held',
      '--color-reserved',
      '--color-success',
      '--color-inactive-text',
    ],
  },
  {
    title: 'نمودار',
    tokens: [
      '--color-chart-1',
      '--color-chart-2',
      '--color-chart-3',
      '--color-chart-4',
      '--color-chart-5',
    ],
  },
];

function Swatch({ token }: { token: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="size-9 shrink-0 rounded-(--radius-sm) border border-(--color-border)"
        style={{ background: `var(${token})` }}
      />
      <code className="text-xs text-(--color-text-soft)" dir="ltr">
        {token.replace('--color-', '')}
      </code>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="vg-panel p-5">
      <h2 className="vg-card__eyebrow">{title}</h2>
      {children}
    </section>
  );
}

export function Gallery() {
  const { mode, theme } = useTheme();
  const today = todayInTehran();
  const toast = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [price, setPrice] = useState<number | null>(2_500_000);
  const [toggled, setToggled] = useState(true);
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');

  return (
    <div className="min-h-dvh bg-(--color-bg) p-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <header className="vg-glass flex flex-wrap items-center justify-between gap-3 rounded-(--radius-lg) p-4">
          <div>
            <h1>گالری توکن‌ها</h1>
            <p className="text-sm text-(--color-text-soft)">
              پوسته فعلی: {theme === 'dark' ? 'تیره' : 'روشن'} · حالت: {mode}
            </p>
          </div>
          <div className="flex gap-1 rounded-(--radius-md) bg-(--color-surface-sunken) p-1">
            {(['light', 'dark', 'system'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                aria-pressed={mode === m}
                className="rounded-(--radius-sm) px-3 py-1.5 text-sm transition-colors duration-(--duration-fast) aria-pressed:bg-(--color-accent) aria-pressed:text-(--color-accent-ink)"
              >
                {m === 'light' ? 'روشن' : m === 'dark' ? 'تیره' : 'سیستم'}
              </button>
            ))}
          </div>
        </header>

        {/* The shared system, generated identically into both apps. Anything
            below it is this app's own. */}
        <SystemGallery />

        {SEMANTIC_GROUPS.map((group) => (
          <Section key={group.title} title={group.title}>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {group.tokens.map((token) => (
                <Swatch key={token} token={token} />
              ))}
            </div>
          </Section>
        ))}

        <Section title="مواد">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="vg-glass grid h-24 place-items-center rounded-(--radius-lg) text-sm">
              شیشه — فقط برای کروم
            </div>
            <div className="vg-panel grid h-24 place-items-center text-sm">
              مات — برای ردیف‌های تکرارشونده
            </div>
            <div className="vg-hatch grid h-24 place-items-center rounded-(--radius-lg) border border-(--color-border) text-sm">
              هاشور — زمان غیرکاری
            </div>
          </div>
        </Section>

        <Section title="وضعیت‌ها">
          <div className="flex flex-wrap gap-2">
            <StatusChip tone="reserved">لغوشده</StatusChip>
            <StatusChip tone="held">در انتظار پرداخت</StatusChip>
            <StatusChip tone="success">انجام‌شده</StatusChip>
            <StatusChip tone="accent">تأییدشده</StatusChip>
            <StatusChip tone="neutral">غیرفعال</StatusChip>
          </div>
          <p className="mt-3 text-xs text-(--color-text-soft)">
            هر وضعیت علاوه بر رنگ، آیکون و متن دارد — رنگ به تنهایی هیچ‌وقت
            حامل معنا نیست.
          </p>
        </Section>

        <Section title="قالب‌بندی">
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            {[
              ['قیمت خدمت', formatToman(2_500_000)],
              ['کارمزد وقتی', formatToman(500_000)],
              ['مدت', formatDuration(90)],
              ['تغییر نسبت به دوره قبل', formatDelta(12.4)],
              ['امروز', jalaliDayLabel(today)],
              ['تاریخ کامل', jalaliFullDate(today)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-b border-(--color-hair) pb-2"
              >
                <dt className="text-(--color-text-soft)">{label}</dt>
                <dd className="vg-num font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </Section>

        {/* At the 7–12% alpha the live field uses, a malformed path is
            invisible. This is the only place the glyphs can actually be
            reviewed, which is why it ships with them. */}
        <Section title="گلیف‌های محیطی">
          <p className="mb-4 text-sm text-(--color-text-soft)">
            شکل‌های پس‌زمینهٔ محیطی، با شفافیت کامل. در صفحهٔ واقعی این‌ها با
            شفافیت حدود ۱۰٪ دیده می‌شوند.
          </p>
          <div className="grid grid-cols-4 gap-4 sm:grid-cols-8">
            {BRAND_GLYPH_SHAPES.map((shape, index) => (
              <div
                key={BRAND_GLYPH_LABELS[index]}
                className="flex flex-col items-center gap-1.5"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={
                    // Alternate the two tiers so both are reviewable in both
                    // themes without a second grid.
                    index % 2 === 0
                      ? 'size-11 text-(--color-accent)'
                      : 'size-11 text-(--color-glyph-soft)'
                  }
                >
                  {shape}
                </svg>
                <span className="text-center text-[0.6875rem] text-(--color-text-faint)">
                  {BRAND_GLYPH_LABELS[index]}
                </span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="اسکلت بارگذاری">
          <div className="flex flex-col gap-2">
            <div className="vg-skeleton h-4 w-2/3" />
            <div className="vg-skeleton h-4 w-1/2" />
            <div className="vg-skeleton h-4 w-1/3" />
          </div>
        </Section>

        <Section title="دکمه‌ها">
          <div className="flex flex-col gap-3">
            {(['sm', 'md', 'lg'] as const).map((size) => (
              <div key={size} className="flex flex-wrap items-center gap-2">
                <Button size={size} icon={<PlusIcon />}>
                  اصلی
                </Button>
                <Button size={size} variant="secondary">
                  ثانویه
                </Button>
                <Button size={size} variant="ghost">
                  شفاف
                </Button>
                <Button size={size} variant="danger">
                  حذف
                </Button>
                <Button size={size} busy>
                  در حال ارسال
                </Button>
                <Button size={size} disabled>
                  غیرفعال
                </Button>
              </div>
            ))}
          </div>
        </Section>

        <Section title="فرم‌ها">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="نام نمایشی" placeholder="آرایشگاه رضا" required />
            <Input
              label="شماره موبایل"
              defaultValue="۰۹۱۲۳۴۵۶۷۸۹"
              hint="این شماره قابل تغییر نیست."
            />
            <Input
              label="نام کاربری"
              defaultValue="reza"
              error="این نام کاربری قبلاً گرفته شده است."
            />
            <MoneyInput
              label="قیمت خدمت"
              valueRial={price}
              onChange={setPrice}
              hint="مبلغ به تومان وارد می‌شود و به ریال ذخیره می‌شود."
              required
            />
            <Select
              label="دسته‌بندی"
              options={[
                { value: 'barber', label: 'آرایشگر' },
                { value: 'tattoo_artist', label: 'تتوکار' },
                { value: 'makeup_artist', label: 'آرایشگر عروس' },
              ]}
            />
            <Textarea label="درباره من" placeholder="چند خط درباره کارتان…" />
            <div className="sm:col-span-2">
              <Toggle
                label="پرداخت کامل"
                hint="اگر خاموش باشد، مشتری بیعانه می‌پردازد و باقی مبلغ حضوری تسویه می‌شود."
                checked={toggled}
                onChange={setToggled}
              />
            </div>
          </div>
        </Section>

        <Section title="کنترل بخش‌بندی">
          <SegmentedControl
            ariaLabel="نمای تقویم"
            value={view}
            onChange={setView}
            segments={[
              { value: 'day', label: 'روز' },
              { value: 'week', label: 'هفته' },
              { value: 'month', label: 'ماه' },
            ]}
          />
        </Section>

        <Section title="لایه‌های شناور">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>
              باز کردن شیت
            </Button>
            <Button variant="secondary" onClick={() => setConfirmOpen(true)}>
              گفتگوی تأیید
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.show('تغییرات ذخیره شد.')}
            >
              اعلان موفق
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.show('ارتباط با سرور برقرار نشد.', 'error')}
            >
              اعلان خطا
            </Button>
          </div>
        </Section>

        <Section title="حالت‌های خالی و خطا">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="vg-panel">
              <EmptyState
                icon={<ScissorsIcon />}
                title="هنوز خدمتی ثبت نشده"
                description="اولین خدمت‌تان را اضافه کنید تا مشتری‌ها بتوانند نوبت بگیرند."
                action={<Button icon={<PlusIcon />}>افزودن خدمت</Button>}
              />
            </div>
            <div className="vg-panel">
              <ErrorState
                title="بارگذاری نشد"
                description="فهرست نوبت‌ها دریافت نشد."
                onRetry={() => toast.show('تلاش دوباره', 'info')}
              />
            </div>
          </div>
        </Section>

        <Sheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="جزئیات نوبت"
          footer={
            <Button block onClick={() => setSheetOpen(false)}>
              بستن
            </Button>
          }
        >
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-(--color-text-soft)">
              نمونهٔ محتوای شیت با تمرکز صفحه‌کلید و قفل اسکرول.
            </p>
            <Input label="یادداشت" placeholder="یادداشت خصوصی…" />
            <div className="flex items-center gap-2">
              <CalendarIcon />
              <span>{jalaliFullDate(today)}</span>
            </div>
          </div>
        </Sheet>

        <ConfirmDialog
          open={confirmOpen}
          title="لغو نوبت"
          description="با لغو این نوبت، مبلغ ۲۵۰٬۰۰۰ تومان به مشتری بازگردانده می‌شود و سهمی برای شما ثبت نمی‌شود."
          confirmLabel="لغو نوبت"
          destructive
          onConfirm={() => {
            setConfirmOpen(false);
            toast.show('نوبت لغو شد.', 'error');
          }}
          onCancel={() => setConfirmOpen(false)}
        />
      </div>
    </div>
  );
}
