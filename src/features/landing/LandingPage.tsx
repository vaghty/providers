import { Link } from 'wouter';
import { TrustSeal } from '@/components/TrustSeal';
import { strings } from '@/lib/strings';
import { toggleTheme, useTheme } from '@/lib/theme';
import { Button } from '@/ui';
import { BrandMark } from '@/components/BrandMark';
import {
  CalendarIcon,
  ChartIcon,
  CheckIcon,
  ClockIcon,
  MoonIcon,
  ScissorsIcon,
  SunIcon,
  UsersIcon,
  WalletIcon,
} from '@/components/icons';

const t = strings.landing;

const FEATURE_ICONS = [
  CalendarIcon,
  WalletIcon,
  ScissorsIcon,
  ClockIcon,
  UsersIcon,
  ChartIcon,
];

function Section({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`mx-auto w-full max-w-5xl px-5 py-14 sm:py-20 ${className}`}>
      {children}
    </section>
  );
}

/**
 * Marketing surface, not a dashboard screen — this is the one place in the app
 * where generous spacing and full glass treatment are correct. The density
 * rules in docs/roadmap.md §1 govern the authenticated app, not this page.
 */
export function LandingPage() {
  const { theme } = useTheme();

  return (
    // No background here: `body` already paints --color-bg, and an opaque fill
    // on this root paints over every `fixed -z-10` layer beneath it — which is
    // why the ambient wash below had never actually rendered.
    <div className="min-h-dvh">
      {/* Ambient wash — pure CSS, no canvas, no RAF loop. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(60rem 40rem at 80% -10%, var(--color-accent-wash), transparent 70%), radial-gradient(50rem 30rem at 10% 10%, var(--color-glass-tint), transparent 65%)',
        }}
      />

      <header className="sticky top-0 z-20">
        <div className="vg-glass mx-auto mt-3 flex w-[min(64rem,calc(100%-1.5rem))] items-center justify-between gap-3 rounded-full px-4 py-2.5">
          {/* The mark, matching the landing site and the authenticated shell.
              This is the first Vaghty surface a provider sees — an
              accent-coloured word here and a logo everywhere else reads as two
              different products. */}
          <span className="vg-brand text-lg">
            <BrandMark size={1.4} />
            {strings.brand.name}
            <span className="hidden text-xs font-normal text-(--color-text-faint) sm:inline">
              برای متخصص‌ها
            </span>
          </span>
          <span className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'پوسته روشن' : 'پوسته تیره'}
              className="grid size-9 place-items-center rounded-full text-(--color-text-soft) transition-colors duration-(--duration-fast) hover:bg-(--color-surface-hover) hover:text-(--color-text)"
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <Link href="/login">
              <Button size="sm" variant="ghost">
                {t.navLogin}
              </Button>
            </Link>
            <Link href="/login">
              <Button size="sm">{t.navStart}</Button>
            </Link>
          </span>
        </div>
      </header>

      {/* ------------------------------ hero ------------------------------ */}
      <Section className="text-center">
        <p className="mb-4 inline-block rounded-full bg-(--color-accent-wash) px-3 py-1 text-xs font-bold text-(--color-accent)">
          {t.heroEyebrow}
        </p>
        <h1 className="text-3xl leading-tight sm:text-5xl">{t.heroTitle}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-(--color-text-soft) sm:text-lg">
          {t.heroBody}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/login">
            <Button size="lg">{t.heroCta}</Button>
          </Link>
          <Link
            href="/login"
            className="text-sm font-bold text-(--color-text-soft) hover:text-(--color-text)"
          >
            {t.heroSecondary}
          </Link>
        </div>
        <p className="mt-4 text-xs text-(--color-text-faint)">{t.heroNote}</p>
      </Section>

      {/* ----------------------------- problem ---------------------------- */}
      <Section>
        <div className="vg-glass rounded-(--radius-lg) p-7 text-center sm:p-10">
          <h2 className="text-xl sm:text-2xl">{t.problemTitle}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-(--color-text-soft)">
            {t.problemBody}
          </p>
          <dl className="mt-8 grid gap-6 sm:grid-cols-3">
            {t.problemStats.map((stat) => (
              <div key={stat.label}>
                <dt className="vg-num text-3xl font-bold text-(--color-accent)">
                  {stat.value}
                </dt>
                <dd className="mt-1 text-xs text-(--color-text-soft)">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      {/* ------------------------------ how ------------------------------- */}
      <Section>
        <h2 className="text-center text-xl sm:text-2xl">{t.howTitle}</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {t.howSteps.map((step, index) => (
            <li key={step.title} className="vg-panel p-5">
              <span className="grid size-8 place-items-center rounded-full bg-(--color-accent) text-sm font-bold text-(--color-accent-ink)">
                {['۱', '۲', '۳'][index]}
              </span>
              <h3 className="mt-3">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-(--color-text-soft)">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      {/* ---------------------------- features ---------------------------- */}
      <Section>
        <h2 className="text-center text-xl sm:text-2xl">{t.featuresTitle}</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.features.map((feature, index) => {
            const Icon = FEATURE_ICONS[index] ?? CalendarIcon;
            return (
              <div key={feature.title} className="vg-panel p-5">
                <span className="grid size-10 place-items-center rounded-(--radius-md) bg-(--color-accent-wash) text-(--color-accent)">
                  <Icon />
                </span>
                <h3 className="mt-3">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-(--color-text-soft)">
                  {feature.body}
                </p>
              </div>
            );
          })}
        </div>
      </Section>

      {/* ---------------------------- pricing ----------------------------- */}
      <Section>
        <div className="vg-glass grid gap-8 rounded-(--radius-lg) p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h2 className="text-xl sm:text-2xl">{t.pricingTitle}</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-(--color-text-soft)">
              {t.pricingBody}
            </p>
            <ul className="mt-5 flex flex-col gap-2">
              {t.pricingPoints.map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 text-(--color-success)">
                    <CheckIcon />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>
          {/* The fee is always its own labeled line, never folded into a
              service price — the same rule the dashboard enforces. */}
          <div className="vg-panel px-8 py-6 text-center lg:min-w-56">
            <p className="text-xs text-(--color-text-soft)">
              {t.pricingFeeLabel}
            </p>
            <p className="vg-num mt-2 text-2xl font-bold text-(--color-accent)">
              {t.pricingFeeValue}
            </p>
            <p className="mt-2 text-xs text-(--color-text-faint)">
              {t.pricingFeeNote}
            </p>
          </div>
        </div>
      </Section>

      {/* ------------------------------ faq ------------------------------- */}
      <Section>
        <h2 className="text-center text-xl sm:text-2xl">{t.faqTitle}</h2>
        <div className="mx-auto mt-8 flex max-w-2xl flex-col gap-2">
          {t.faq.map((entry) => (
            <details
              key={entry.q}
              className="vg-panel group px-5 py-4 [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold">
                {entry.q}
                <span className="text-(--color-text-faint) transition-transform duration-(--duration-fast) group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-(--color-text-soft)">
                {entry.a}
              </p>
            </details>
          ))}
        </div>
      </Section>

      {/* ---------------------------- final cta --------------------------- */}
      <Section className="text-center">
        <div className="vg-glass rounded-(--radius-lg) p-8 sm:p-12">
          <h2 className="text-xl sm:text-2xl">{t.finalTitle}</h2>
          <p className="mt-2 text-sm text-(--color-text-soft)">{t.finalBody}</p>
          <Link href="/login">
            <Button size="lg" className="mt-6">
              {t.heroCta}
            </Button>
          </Link>
        </div>
      </Section>

      <footer className="flex flex-col items-center gap-4 border-t border-(--color-hair) px-5 py-8 text-center text-xs text-(--color-text-faint)">
        <TrustSeal />
        {t.footerNote}
      </footer>
    </div>
  );
}
