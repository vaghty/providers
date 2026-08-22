import { useCallback, useEffect, useRef, useState } from 'react';
import { requestOtp, verifyOtp } from '@/api/auth';
import { describeError, strings } from '@/lib/strings';
import { toLatinDigits } from '@/domain/money';
import { useSession } from '@/auth/session';

const PHONE_PATTERN = /^(?:\+98|0098|98|0)?9\d{9}$/;
const CODE_LENGTH = 5;
const RESEND_SECONDS = 120;

export type OtpStep = 'phone' | 'code';

export interface OtpFlow {
  step: OtpStep;
  phone: string;
  submitting: boolean;
  error: string | null;
  resendSeconds: number;
  submitPhone: (raw: string) => Promise<void>;
  submitCode: (raw: string) => Promise<void>;
  resend: () => Promise<void>;
  editPhone: () => void;
}

export function useOtpFlow(): OtpFlow {
  const { signIn } = useSession();
  const [step, setStep] = useState<OtpStep>('phone');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);

  // An absolute target rather than a decrementing counter: a decrementing
  // counter drifts badly when the tab is backgrounded, and a barber checking
  // an SMS is by definition leaving the tab.
  const resendTarget = useRef<number>(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const id = setInterval(() => {
      const remaining = Math.ceil((resendTarget.current - Date.now()) / 1000);
      setResendSeconds(remaining > 0 ? remaining : 0);
    }, 1000);
    return () => clearInterval(id);
  }, [resendSeconds]);

  const startResendTimer = useCallback((seconds: number) => {
    resendTarget.current = Date.now() + seconds * 1000;
    setResendSeconds(seconds);
  }, []);

  const sendCode = useCallback(
    async (normalized: string) => {
      const result = await requestOtp(normalized);
      startResendTimer(result.expiresInSeconds || RESEND_SECONDS);
    },
    [startResendTimer],
  );

  const submitPhone = useCallback(
    async (raw: string) => {
      const normalized = toLatinDigits(raw).replace(/[\s-]/g, '');
      if (!PHONE_PATTERN.test(normalized)) {
        setError(strings.auth.phoneInvalid);
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        await sendCode(normalized);
        setPhone(normalized);
        setStep('code');
      } catch (cause) {
        setError(describeError(cause));
      } finally {
        setSubmitting(false);
      }
    },
    [sendCode],
  );

  const submitCode = useCallback(
    async (raw: string) => {
      const code = toLatinDigits(raw).replace(/\D/g, '');
      if (code.length !== CODE_LENGTH) {
        setError(strings.auth.codeInvalid);
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        const tokens = await verifyOtp(phone, code);
        await signIn(tokens.accessToken, tokens.refreshToken);
      } catch (cause) {
        setError(describeError(cause));
      } finally {
        setSubmitting(false);
      }
    },
    [phone, signIn],
  );

  const resend = useCallback(async () => {
    if (resendSeconds > 0 || !phone) return;
    setSubmitting(true);
    setError(null);
    try {
      await sendCode(phone);
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setSubmitting(false);
    }
  }, [phone, resendSeconds, sendCode]);

  const editPhone = useCallback(() => {
    setStep('phone');
    setError(null);
  }, []);

  return {
    step,
    phone,
    submitting,
    error,
    resendSeconds,
    submitPhone,
    submitCode,
    resend,
    editPhone,
  };
}

export const OTP_CODE_LENGTH = CODE_LENGTH;
export { PHONE_PATTERN };
