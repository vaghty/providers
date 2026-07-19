import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Input } from '@/components/Field';
import { OTP_CODE_LENGTH, useOtpFlow } from '@/features/auth/useOtpFlow';
import { faDigits, formatCountdown, formatPhone } from '@/lib/format';
import { strings } from '@/lib/strings';

export function LoginPage() {
  const flow = useOtpFlow();
  const [phoneValue, setPhoneValue] = useState('');
  const [codeValue, setCodeValue] = useState('');

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (flow.step === 'phone') {
      void flow.submitPhone(phoneValue);
    } else {
      void flow.submitCode(codeValue);
    }
  }

  return (
    // `body` paints --color-bg; an opaque fill here would hide the ambient
    // backdrop, which sits at `fixed -z-10`.
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="text-2xl font-bold text-(--color-accent)">
            {strings.brand.name}
          </p>
          <h1 className="mt-3">{strings.auth.title}</h1>
          <p className="mt-1 text-sm text-(--color-text-soft)">
            {flow.step === 'phone'
              ? strings.auth.subtitle
              : strings.auth.codeHint(formatPhone(flow.phone))}
          </p>
        </div>

        <form onSubmit={onSubmit} className="vg-glass rounded-(--radius-lg) p-5">
          {flow.step === 'phone' ? (
            <Input
              label={strings.auth.phoneLabel}
              placeholder={strings.auth.phonePlaceholder}
              value={phoneValue}
              onChange={(event) => setPhoneValue(event.target.value)}
              error={flow.error ?? undefined}
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              autoFocus
              dir="ltr"
              required
            />
          ) : (
            <Input
              label={strings.auth.codeLabel}
              value={codeValue}
              onChange={(event) => setCodeValue(event.target.value)}
              error={flow.error ?? undefined}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={OTP_CODE_LENGTH}
              autoFocus
              dir="ltr"
              className="text-center text-lg tracking-[0.4em]"
              required
            />
          )}

          <Button
            type="submit"
            block
            size="lg"
            loading={flow.submitting}
            className="mt-4"
          >
            {flow.step === 'phone' ? strings.auth.sendCode : strings.auth.verify}
          </Button>

          {flow.step === 'code' && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={flow.editPhone}>
                {strings.auth.editPhone}
              </Button>
              {flow.resendSeconds > 0 ? (
                <span className="vg-num text-xs text-(--color-text-soft)">
                  {strings.auth.resendIn(
                    formatCountdown(flow.resendSeconds * 1000),
                  )}
                </span>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void flow.resend()}
                >
                  {strings.auth.resend}
                </Button>
              )}
            </div>
          )}
        </form>

        <p className="mt-4 text-center text-xs text-(--color-text-faint)">
          کد {faDigits(OTP_CODE_LENGTH)} رقمی به شماره شما پیامک می‌شود.
        </p>
      </div>
    </main>
  );
}
