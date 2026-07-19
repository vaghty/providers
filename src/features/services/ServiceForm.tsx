import { useState } from 'react';
import { Button } from '@/components/Button';
import { Input, Toggle } from '@/components/Field';
import { MoneyInput } from '@/components/MoneyInput';
import { Sheet } from '@/components/Sheet';
import { faDigits, tomanValue } from '@/lib/format';
import type { CreateServicePayload, Service } from '@/api/types';

/** Backend bounds from CreateServiceDto — mirrored here so the provider is
 *  told before the request, not after a 400. */
const MIN_DURATION = 5;
const MAX_DURATION = 480;
const DURATION_PRESETS = [15, 20, 30, 45, 60, 90, 120];
/** Rial. Common Tehran barber price points, as one-tap shortcuts. */
const PRICE_PRESETS = [1_000_000, 2_000_000, 3_000_000, 5_000_000];

export interface ServiceFormProps {
  open: boolean;
  /** Null means "create". */
  service: Service | null;
  /** Seed values for a new service — used by the onboarding templates so a
   *  tapped suggestion arrives with its name and duration already filled. */
  prefill?: { name?: string; durationMin?: number };
  saving: boolean;
  onSubmit: (payload: CreateServicePayload) => void;
  onClose: () => void;
}

export function ServiceForm({
  open,
  service,
  prefill,
  saving,
  onSubmit,
  onClose,
}: ServiceFormProps) {
  const [name, setName] = useState(service?.name ?? prefill?.name ?? '');
  const [durationMin, setDurationMin] = useState(
    service?.durationMin ?? prefill?.durationMin ?? 30,
  );
  const [priceRial, setPriceRial] = useState<number | null>(
    service?.priceRial ?? null,
  );
  const [isFullPrice, setIsFullPrice] = useState(service?.isFullPrice ?? true);
  const [touched, setTouched] = useState(false);

  const isFree = priceRial === 0;

  // Remount on a different service resets the fields — cheaper and less
  // error-prone than syncing props into state with an effect.
  const nameError = touched && name.trim() === '' ? 'نام خدمت لازم است.' : undefined;
  const priceError =
    touched && priceRial === null ? 'قیمت خدمت لازم است.' : undefined;
  const durationError =
    durationMin < MIN_DURATION || durationMin > MAX_DURATION
      ? `مدت باید بین ${faDigits(MIN_DURATION)} تا ${faDigits(MAX_DURATION)} دقیقه باشد.`
      : undefined;

  function submit() {
    setTouched(true);
    if (name.trim() === '' || priceRial === null || durationError) return;
    onSubmit({
      name: name.trim(),
      durationMin,
      priceRial,
      isFullPrice,
    });
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={service ? 'ویرایش خدمت' : 'افزودن خدمت'}
      footer={
        <div className="flex gap-2">
          <Button block loading={saving} onClick={submit}>
            ذخیره
          </Button>
          <Button block variant="secondary" disabled={saving} onClick={onClose}>
            انصراف
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label="نام خدمت"
          placeholder="اصلاح مو"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={nameError}
          maxLength={120}
          autoFocus
          required
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">
            مدت زمان
            <span className="text-(--color-danger)" aria-hidden="true">
              {' '}
              *
            </span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={durationMin === preset}
                onClick={() => setDurationMin(preset)}
                className="rounded-(--radius-sm) border border-(--color-border) px-3 py-1.5 text-sm transition-colors duration-(--duration-fast) aria-pressed:border-transparent aria-pressed:bg-(--color-accent) aria-pressed:text-(--color-accent-ink)"
              >
                {faDigits(preset)}
              </button>
            ))}
          </div>
          <Input
            label="مدت دلخواه (دقیقه)"
            type="number"
            inputMode="numeric"
            min={MIN_DURATION}
            max={MAX_DURATION}
            value={durationMin}
            onChange={(event) => setDurationMin(Number(event.target.value))}
            error={durationError}
          />
        </div>

        <div className="flex flex-col gap-2">
          <MoneyInput
            label="قیمت"
            valueRial={priceRial}
            onChange={setPriceRial}
            error={priceError}
            hint="برای خدمت رایگان، صفر وارد کنید."
            required
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={priceRial === 0}
              onClick={() => setPriceRial(0)}
              className="rounded-full border border-(--color-border) px-3 py-1 text-xs transition-colors duration-(--duration-fast) aria-pressed:border-transparent aria-pressed:bg-(--color-accent) aria-pressed:text-(--color-accent-ink)"
            >
              رایگان
            </button>
            {PRICE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-pressed={priceRial === preset}
                onClick={() => setPriceRial(preset)}
                className="vg-num rounded-full border border-(--color-border) px-3 py-1 text-xs transition-colors duration-(--duration-fast) aria-pressed:border-transparent aria-pressed:bg-(--color-accent) aria-pressed:text-(--color-accent-ink)"
              >
                {tomanValue(preset)}
              </button>
            ))}
          </div>
        </div>

        {/* A free service has nothing to prepay, so the full-price switch has
            no meaning — hiding it is clearer than showing a control that
            cannot change anything. */}
        {!isFree && (
          <div className="vg-panel p-3.5">
            <Toggle
              label="پرداخت کامل هنگام رزرو"
              hint={
                isFullPrice
                  ? 'مشتری کل مبلغ خدمت را همان موقع پرداخت می‌کند.'
                  : 'مشتری فقط بیعانه می‌پردازد و باقی مبلغ را حضوری تسویه می‌کند.'
              }
              checked={isFullPrice}
              onChange={setIsFullPrice}
            />
          </div>
        )}

        {isFree && (
          <p className="rounded-(--radius-md) bg-(--color-accent-wash) px-3.5 py-3 text-xs text-(--color-text-soft)">
            این خدمت رایگان است. مشتری بابت خود خدمت چیزی پرداخت نمی‌کند، اما
            برای رزرو نوبت همچنان کارمزد وقتی را می‌پردازد.
          </p>
        )}

        {service && (
          <p className="text-xs text-(--color-text-soft)">
            تغییر قیمت روی نوبت‌های گذشته اثری ندارد — قیمت هر نوبت در لحظه
            رزرو ثبت شده است.
          </p>
        )}
      </div>
    </Sheet>
  );
}
