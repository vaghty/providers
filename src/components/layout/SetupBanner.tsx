import { useState } from 'react';
import { Link } from 'wouter';
import { AlertIcon, CloseIcon } from '@/components/icons';
import { useSession } from '@/auth/session';

/**
 * The replacement for the old forced redirect to /onboarding.
 *
 * A provider who has not finished setup is not bookable, which they need to
 * know — but telling them with a redirect made every other page unreachable,
 * including the pages that would have let them finish. A banner says the same
 * thing without taking the app away, and dismisses for the session.
 */
export function SetupBanner() {
  const { provider } = useSession();
  const [dismissed, setDismissed] = useState(false);

  if (!provider || provider.profileComplete || dismissed) return null;

  return (
    <div className="vg-panel mb-4 border-(--color-held) p-3.5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0 text-(--color-held)">
          <AlertIcon />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-(--color-held)">
            پروفایل شما هنوز کامل نیست
          </p>
          <p className="mt-1 text-xs text-(--color-text-soft)">
            تا زمانی که حداقل یک خدمت و ساعات کاری ثبت نکنید، مشتری‌ها
            نمی‌توانند از لینک شما نوبت بگیرند.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-bold">
            <Link
              href="/onboarding"
              className="rounded-(--radius-sm) bg-(--color-accent) px-3 py-1.5 text-(--color-accent-ink)"
            >
              تکمیل راه‌اندازی
            </Link>
            <Link
              href="/services"
              className="rounded-(--radius-sm) border border-(--color-border) px-3 py-1.5 text-(--color-text-soft)"
            >
              افزودن خدمت
            </Link>
            <Link
              href="/schedule"
              className="rounded-(--radius-sm) border border-(--color-border) px-3 py-1.5 text-(--color-text-soft)"
            >
              ساعات کاری
            </Link>
          </div>
        </div>
        <button
          type="button"
          aria-label="بستن"
          onClick={() => setDismissed(true)}
          className="grid size-7 shrink-0 place-items-center rounded-(--radius-sm) text-(--color-text-faint) transition-colors duration-(--duration-fast) hover:bg-(--color-surface-hover) hover:text-(--color-text)"
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}
