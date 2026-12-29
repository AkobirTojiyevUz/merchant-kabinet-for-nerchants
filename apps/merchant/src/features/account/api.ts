import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { ISODate, Me } from '@/shared/types/domain';

export interface AccountSession {
  id: string;
  /** «Chrome · Windows», or `UNKNOWN_DEVICE` when neither browser nor system is recognised. */
  device: string;
  /** `city` is in the contract too, but always null until GeoIP is connected: not shown. */
  ip: string;
  /** How the session was opened: password, password + SMS, E-IMZO. */
  method: string;
  createdAt: ISODate;
  lastSeenAt: ISODate;
  current: boolean;
}

/** What the server sends for a session opened by a script or a tool rather than a browser. */
export const UNKNOWN_DEVICE = 'API/Automated';

export interface SessionsInfo {
  sessions: AccountSession[];
  lastLogin: { at: ISODate } | null;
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
