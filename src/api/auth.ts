import { request } from '@/api/http';
import type { AuthTokens, OtpRequestResponse } from '@/api/types';

const ROLE = 'provider' as const;

export function requestOtp(phone: string): Promise<OtpRequestResponse> {
  return request<OtpRequestResponse>('/auth/otp/request', {
    method: 'POST',
    body: { phone, role: ROLE },
  });
}

export function verifyOtp(phone: string, code: string): Promise<AuthTokens> {
  return request<AuthTokens>('/auth/otp/verify', {
    method: 'POST',
    body: { phone, role: ROLE, code },
  });
}

export function logout(refreshToken: string): Promise<void> {
  return request<void>('/auth/logout', {
    method: 'POST',
    auth: true,
    body: { refreshToken },
  });
}
