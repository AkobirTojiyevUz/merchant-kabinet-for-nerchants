import { queryOptions } from '@tanstack/react-query';
import { unwrap } from '@uzcard/ui';
import { http } from '@/shared/api';
import type {
  ApplicationDocument,
  ApplicationInput,
  CompletePayload,
  CompleteResult,
  DeclineReason,
  KeyTag,
  OtpSent,
  RegistrationSession,
  Tariff,
} from './types';

export const registrationApi = {
  tariff: () => unwrap(http.get<Tariff>('/tariffs/public')),
  keyTags: () => unwrap(http.get<Record<string, KeyTag>>('/registration/key-tags')),
  /**
   * `pkcs7` signs an E-IMZO-SERVER challenge; requisites come from its certificate.
   * An open application of the same person is returned instead of a new one.
   */
  start: (pkcs7: string) => unwrap(http.post<RegistrationSession>('/registration/sessions', { pkcs7 })),
  session: (id: string) => unwrap(http.get<RegistrationSession>(`/registration/sessions/${id}`)),
  nameAvailable: (name: string) =>
    unwrap(http.get<{ available: boolean }>('/registration/name-availability', { params: { name } })),
  loginAvailable: (login: string) =>
    unwrap(http.get<{ available: boolean }>('/registration/login-availability', { params: { login } })),
  sendOtp: (id: string, phone: string) =>
    unwrap(http.post<OtpSent>(`/registration/sessions/${id}/otp/send`, { phone })),
  verifyOtp: (id: string, phone: string, code: string) =>
    unwrap(http.post<void>(`/registration/sessions/${id}/otp/verify`, { phone, code })),
  /** Saves the form into the application and returns the document the director signs. */
  signingDocument: (id: string, input: ApplicationInput) =>
    unwrap(http.post<ApplicationDocument>(`/registration/sessions/${id}/signing-document`, input)),
  /** No token in the answer: the new owner signs in with the login and password right after. */
  complete: (id: string, payload: CompletePayload) =>
    unwrap(http.post<CompleteResult>(`/registration/sessions/${id}/complete`, payload)),
  decline: (id: string, reason: DeclineReason) =>
    unwrap(http.post<void>(`/registration/sessions/${id}/decline`, { reason })),
  callback: (storeName: string, phone: string) =>
    unwrap(http.post<{ id: string }>('/callback-requests', { storeName, phone })),
};

export const registrationKeys = {
  session: (id: string) => ['registration', 'session', id] as const,
};

/** An application under operator review changes on its own; others only when the user acts. */
const REVIEW_POLL_MS = 30_000;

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
      refetchInterval: (query) => (query.state.data?.status === 'review' ? REVIEW_POLL_MS : false),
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
