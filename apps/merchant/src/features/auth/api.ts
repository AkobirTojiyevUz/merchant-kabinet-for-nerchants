import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { ISODate, SystemRole } from '@/shared/types/domain';

export type LoginResult =
  { next: 'done'; token: string } | { next: 'otp'; challengeId: string; maskedPhone: string };

export interface InviteInfo {
  merchantName: string;
  systemRole: SystemRole | null;
  roleName: string;
  branches: string | null;
  invitedBy: string;
  phone: string;
  suggestedLogin: string;
  expiresAt: ISODate;
}

export const LOGIN_PATTERN = /^[a-z0-9][a-z0-9.-]{3,31}$/;

export const authApi = {
  login: (identifier: string, password: string) =>
    unwrap(http.post<LoginResult>('/auth/login', { identifier, password })),
  /** `pkcs7` signs an E-IMZO-SERVER challenge; the backend finds the user by the certificate's PINFL. */
  loginWithEds: (pkcs7: string) => unwrap(http.post<LoginResult>('/auth/eds', { pkcs7 })),
  verifyOtp: (challengeId: string, code: string) =>
    unwrap(http.post<{ token: string }>('/auth/login/otp', { challengeId, code })),
  resendOtp: (challengeId: string) => unwrap(http.post<void>('/auth/otp/resend', { challengeId })),
  requestReset: (phone: string) => unwrap(http.post<void>('/auth/password-reset/request', { phone })),
  confirmReset: (phone: string, code: string, password: string) =>
    unwrap(http.post<void>('/auth/password-reset/confirm', { phone, code, password })),
  invite: (token: string) => unwrap(http.get<InviteInfo>(`/invites/${token}`)),
  acceptInvite: (token: string, login: string, password: string) =>
    unwrap(http.post<{ token: string }>(`/invites/${token}/accept`, { login, password })),
};
