/**
 * GENERATED FILE — DO NOT EDIT.
 *
 * The design-system proof surface. Written by `node tools/ds-sync.mjs` from
 * tools/ds/gallery.mjs, identically into both apps. See that file for why.
 */

import { useState } from 'react';
import {
  Button,
  Callout,
  Card,
  CardEyebrow,
  CardFooter,
  CardTitle,
  Chip,
  Field,
  IconPlate,
  Input,
  MoneyBreakdown,
  Select,
  Stat,
  StatGrid,
  Surface,
  Tabs,
  Tag,
  Textarea,
  type ButtonVariant,
  type SurfaceLevel,
} from '@/ui';

/** A labelled block, so the gallery itself reads as one system. */
function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-(length:--text-lg) font-bold text-(--text-primary)">{title}</h2>
        {note && <p className="text-(length:--text-sm) text-(--text-tertiary)">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

const SURFACES: SurfaceLevel[] = ['flat', 'default', 'raised', 'sunken', 'accent'];
const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'ghost', 'danger'];

const TAB_ITEMS = [
  { value: 'all', label: 'همه' },
  { value: 'upcoming', label: 'پیش‌رو', badge: 3 },
  { value: 'past', label: 'گذشته' },
] as const;

export function SystemGallery() {
  const [tab, setTab] = useState<(typeof TAB_ITEMS)[number]['value']>('all');
  const [invalid, setInvalid] = useState(false);

  return (
    <div className="flex flex-col gap-10 py-6">
      <header className="flex flex-col gap-1">
        <p className="vg-eyebrow">Vaghty Token Standard</p>
        <h1 className="text-(length:--text-2xl) font-extrabold text-(--text-primary)">
          سیستم طراحی
        </h1>
        <p className="text-(length:--text-sm) text-(--text-secondary)">
          این صفحه در هر دو اپلیکیشن یکسان تولید می‌شود. اگر دو نسخه‌اش فرق داشته
          باشند، یعنی سیستم طراحی مشترک نیست.
        </p>
      </header>

      <Section
        title="سطح‌ها"
        note="هیچ سطحی را جا نیندازید — پنل روی کارت روی صفحه یعنی ۰ → ۱ → ۲."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SURFACES.map((level) => (
            <Surface key={level} level={level} className="p-5">
              <p className="text-(length:--text-sm) font-bold text-(--text-primary)">{level}</p>
              <p className="text-(length:--text-xs) text-(--text-tertiary)">
                متن ثانویه روی این سطح
              </p>
            </Surface>
          ))}
        </div>
      </Section>

      <Section title="دکمه‌ها" note="شش حالت: عادی، هاور، فشرده، فوکوس، غیرفعال، در حال انجام.">
        {VARIANTS.map((variant) => (
          <Row key={variant}>
            <Button variant={variant} size="sm">
              کوچک
            </Button>
            <Button variant={variant}>متوسط</Button>
            <Button variant={variant} size="lg">
              بزرگ
            </Button>
            <Button variant={variant} disabled>
              غیرفعال
            </Button>
            <Button variant={variant} busy>
              در حال انجام
            </Button>
          </Row>
        ))}
        <Button block>تمام‌عرض</Button>
      </Section>

      <Section title="برچسب‌ها">
        <Row>
          <Tag>خنثی</Tag>
          <Tag tone="accent">تأکید</Tag>
          <Tag tone="positive">موفق</Tag>
          <Tag tone="negative">خطا</Tag>
          <Chip>چیپ</Chip>
          <IconPlate>◆</IconPlate>
          <IconPlate tone="accent">◆</IconPlate>
          <IconPlate size="sm">◆</IconPlate>
        </Row>
      </Section>

      <Section title="کارت">
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <CardEyebrow>عنوان بخش</CardEyebrow>
            <CardTitle>کارت ساده</CardTitle>
            <p className="vg-card__body">
              متن بدنه‌ی کارت با ریتم عمودی استاندارد سیستم.
            </p>
            <CardFooter>
              <Button variant="ghost" size="sm">
                اقدام
              </Button>
            </CardFooter>
          </Card>
          <Card interactive as="button">
            <CardTitle>کارت تعاملی</CardTitle>
            <p className="vg-card__body">با هاور بالا می‌آید و حلقه‌ی فوکوس دارد.</p>
          </Card>
        </div>
      </Section>

      <Section title="فرم">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نام" hint="همان‌طور که مشتری می‌بیند">
            {(props) => <Input {...props} placeholder="مثلاً آرایشگاه نیل" />}
          </Field>
          <Field label="نوع کسب‌وکار">
            {(props) => (
              <Select {...props} defaultValue="">
                <option value="" disabled>
                  انتخاب کنید
                </option>
                <option value="barber">آرایشگاه</option>
                <option value="clinic">کلینیک</option>
              </Select>
            )}
          </Field>
          <Field
            label="توضیحات"
            error={invalid ? 'این فیلد الزامی است.' : undefined}
            className="sm:col-span-2"
          >
            {(props) => <Textarea {...props} placeholder="چند خط درباره‌ی خدمات" />}
          </Field>
        </div>
        <Row>
          <Button variant="secondary" size="sm" onClick={() => setInvalid((v) => !v)}>
            {invalid ? 'پاک کردن خطا' : 'نمایش حالت خطا'}
          </Button>
        </Row>
      </Section>

      <Section title="تب‌ها" note="با کلیدهای جهت‌دار هم کار می‌کند (RTL-aware).">
        <Tabs items={TAB_ITEMS} value={tab} onChange={setTab} label="نمونه تب‌ها" />
      </Section>

      <Section title="آمار">
        <StatGrid>
          <Stat label="نوبت‌های این ماه" value="۱۲۴" />
          <Stat label="درآمد" value="۸٫۴ م" tone="accent" meta="نسبت به ماه قبل +۱۲٪" />
          <Stat label="تسویه‌شده" value="۶٫۱ م" tone="positive" />
          <Stat label="کنسلی" value="۷" tone="negative" meta="۲ مورد دیرهنگام" />
        </StatGrid>
      </Section>

      <Section
        title="صورت‌حساب"
        note="پرتکرارترین ساختار محصول: ودیعه، ضمانت، باقی‌مانده، کارمزد."
      >
        <MoneyBreakdown
          lines={[
            { label: 'مبلغ خدمت', rial: 5_000_000 },
            { label: 'ودیعه (۳۰٪)', rial: 1_500_000 },
            { label: 'ضمانت نوبت (۳٫۵٪)', rial: 175_000 },
            { label: 'کارمزد وقتی', rial: 500_000, kind: 'debit' },
            { label: 'پرداخت شما اکنون', rial: 1_675_000, kind: 'total' },
          ]}
          note="باقی‌مانده ۳۵۰٬۰۰۰ تومان هنگام مراجعه پرداخت می‌شود."
        />
      </Section>

      <Section title="یادداشت‌ها">
        <Callout title="روش محاسبه">
          درصدها روی مبلغ خدمت اعمال می‌شوند، نه روی مبلغ پرداختی.
        </Callout>
        <Callout tone="accent" title="اعتبار">
          پرداخت بیشتر از حداقل، اعتبار شما را بالا می‌برد.
        </Callout>
        <Callout tone="negative" title="کنسلی دیرهنگام">
          کمتر از ۲۴ ساعت مانده به نوبت، کل ودیعه‌ی پایه کسر می‌شود.
        </Callout>
      </Section>

      <Section title="جدول">
        <div className="vg-table-wrap">
          <table className="vg-table">
            <thead>
              <tr>
                <th scope="col">خدمت</th>
                <th scope="col">مدت</th>
                <th scope="col" className="vg-num">
                  مبلغ
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">اصلاح مو</th>
                <td>۴۵ دقیقه</td>
                <td className="vg-num">۵۰۰٬۰۰۰</td>
              </tr>
              <tr>
                <th scope="row">رنگ</th>
                <td>۹۰ دقیقه</td>
                <td className="vg-num">۱٬۲۰۰٬۰۰۰</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
