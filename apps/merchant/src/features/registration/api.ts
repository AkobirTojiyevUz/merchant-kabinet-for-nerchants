import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type { CompletePayload, DeclineReason, KeyTag, RegistrationSession, Tariff } from './types';

export const registrationApi = {
  tariff: () => unwrap(http.get<Tariff>('/tariffs/public')),
  keyTags: () => unwrap(http.get<Record<string, KeyTag>>('/registration/key-tags')),
  /** `pkcs7` signs an E-IMZO-SERVER challenge; requisites come from its certificate. */
  start: (pkcs7: string) => unwrap(http.post<RegistrationSession>('/registration/sessions', { pkcs7 })),
  session: (id: string) => unwrap(http.get<RegistrationSession>(`/registration/sessions/${id}`)),
  nameAvailable: (name: string) =>
    unwrap(http.get<{ available: boolean }>('/registration/name-availability', { params: { name } })),
  loginAvailable: (login: string) =>
    unwrap(http.get<{ available: boolean }>('/registration/login-availability', { params: { login } })),
  sendOtp: (id: string, phone: string) =>
    unwrap(http.post<void>(`/registration/sessions/${id}/otp/send`, { phone })),
  verifyOtp: (id: string, phone: string, code: string) =>
    unwrap(http.post<void>(`/registration/sessions/${id}/otp/verify`, { phone, code })),
  complete: (id: string, payload: CompletePayload) =>
    unwrap(http.post<{ token: string }>(`/registration/sessions/${id}/complete`, payload)),
  decline: (id: string, reason: DeclineReason) =>
    unwrap(http.post<void>(`/registration/sessions/${id}/decline`, { reason })),
  callback: (storeName: string, phone: string) =>
    unwrap(http.post<void>('/callback-requests', { storeName, phone })),
};

export const registrationKeys = {
  session: (id: string) => ['registration', 'session', id] as const,
};

export const registrationQueries = {
  tariff: () => queryOptions({ queryKey: ['tariff'], queryFn: registrationApi.tariff, staleTime: Infinity }),
  keyTags: () =>
    queryOptions({
      queryKey: ['registration', 'key-tags'],
      queryFn: registrationApi.keyTags,
      staleTime: Infinity,
    }),
  session: (id: string) =>
    queryOptions({
      queryKey: registrationKeys.session(id),
      queryFn: () => registrationApi.session(id),
      refetchInterval: (query) => (query.state.data?.status === 'fetching' ? 1000 : false),
    }),
  availability: (kind: 'name' | 'login', value: string) =>
    queryOptions({
      queryKey: ['registration', `${kind}-availability`, value],
      queryFn: () =>
        kind === 'name' ? registrationApi.nameAvailable(value) : registrationApi.loginAvailable(value),
      enabled: value.length > 0,
      staleTime: 60_000,
    }),
};
