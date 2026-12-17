import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { ISODate, SystemRole } from '@/shared/types/domain';

/** `done` — the access token is here and the refresh token is in the `mc_rt` cookie. */
export type LoginResult =
  | { next: 'done'; accessToken: string }
  | { next: 'otp'; challengeId: string; maskedPhone: string; expiresIn: number };

interface AccessToken {
  accessToken: string;
  expiresIn: number;
}

export interface InviteInfo {
  merchantName: string;
  systemRole: SystemRole | null;
  roleName: string;
  branches: string | null;
  invitedBy: string;
  maskedPhone: string;
  suggestedLogin: string;
  expiresAt: ISODate;
  /** The person already has a login (another entity's staff): only the current password is asked. */
  existingAccount: boolean;
}

export const LOGIN_PATTERN = /^[a-z0-9][a-z0-9.-]{3,31}$/;

export const authApi = {
  login: (identifier: string, password: string) =>
    unwrap(http.post<LoginResult>('/auth/login', { identifier, password })),
  /** `pkcs7` signs an E-IMZO-SERVER challenge; the backend finds the user by the certificate's PINFL. */
  loginWithEds: (pkcs7: string) => unwrap(http.post<LoginResult>('/auth/eds', { pkcs7 })),
  verifyOtp: (challengeId: string, code: string) =>
    unwrap(http.post<AccessToken>('/auth/login/otp', { challengeId, code })),
  resendOtp: (challengeId: string) =>
    unwrap(http.post<{ challengeId: string; maskedPhone: string }>('/auth/otp/resend', { challengeId })),
  requestReset: (phone: string) => unwrap(http.post<void>('/auth/password-reset/request', { phone })),
  confirmReset: (phone: string, code: string, password: string) =>
    unwrap(http.post<void>('/auth/password-reset/confirm', { phone, code, password })),
  invite: (token: string) => unwrap(http.get<InviteInfo>(`/invites/${token}`)),
  /** `login` is ignored for an existing account; `password` is then its current password. */
  acceptInvite: (token: string, password: string, login?: string) =>
    unwrap(http.post<AccessToken>(`/invites/${token}/accept`, { login, password })),
};
