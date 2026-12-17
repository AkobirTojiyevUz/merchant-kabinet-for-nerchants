import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { ISODate, Me } from '@/shared/types/domain';

export interface AccountSession {
  id: string;
  device: string;
  /** Resolved from the IP; null when unknown (local networks), then the IP is shown. */
  city: string | null;
  ip: string;
  /** How the session was opened: password, password + SMS, E-IMZO. */
  method: string;
  createdAt: ISODate;
  lastSeenAt: ISODate;
  current: boolean;
}

export interface SessionsInfo {
  sessions: AccountSession[];
  lastLogin: { at: ISODate; city: string | null } | null;
}

export const accountApi = {
  updateEmail: (email: string | null) => unwrap(http.put<Me>('/me', { email })),
  changePassword: (current: string, password: string) =>
    unwrap(http.post<void>('/me/password', { current, password })),
  /** The code switches 2FA to the opposite of its current state. */
  sendTwoFactorCode: () => unwrap(http.post<{ maskedPhone: string }>('/me/2fa/otp')),
  setTwoFactor: (enabled: boolean, code: string) => unwrap(http.post<Me>('/me/2fa', { enabled, code })),
  sessions: () => unwrap(http.get<SessionsInfo>('/me/sessions')),
  endOtherSessions: () => unwrap(http.delete<void>('/me/sessions/others')),
};

export const sessionsQuery = queryOptions({ queryKey: ['me', 'sessions'], queryFn: accountApi.sessions });
